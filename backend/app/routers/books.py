from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Book, Loan
from app.schemas import BookCreate, BookResponse, BookUpdate

router = APIRouter(prefix="/books", tags=["books"])


@router.post("", response_model=BookResponse, status_code=201)
def create_book(body: BookCreate, db: Session = Depends(get_db)):
    book = Book(
        title=body.title,
        author=body.author,
        isbn=body.isbn,
        published_year=body.published_year,
        total_copies=body.total_copies,
        available_copies=body.total_copies,
    )
    db.add(book)
    db.commit()
    db.refresh(book)
    return book


@router.get("", response_model=List[BookResponse])
def list_books(
    search: Optional[str] = Query(None, description="Search by title or author"),
    db: Session = Depends(get_db),
):
    q = db.query(Book)
    if search:
        pattern = f"%{search}%"
        q = q.filter(or_(Book.title.ilike(pattern), Book.author.ilike(pattern)))
    return q.order_by(Book.title).all()


@router.get("/{book_id}", response_model=BookResponse)
def get_book(book_id: UUID, db: Session = Depends(get_db)):
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book


@router.put("/{book_id}", response_model=BookResponse)
def update_book(book_id: UUID, body: BookUpdate, db: Session = Depends(get_db)):
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    data = body.model_dump(exclude_unset=True)

    if "total_copies" in data:
        diff = data["total_copies"] - book.total_copies
        new_available = book.available_copies + diff
        if new_available < 0:
            raise HTTPException(
                status_code=400,
                detail="Cannot reduce total_copies below the number currently on loan",
            )
        data["available_copies"] = new_available

    for field, value in data.items():
        setattr(book, field, value)

    db.commit()
    db.refresh(book)
    return book


@router.delete("/{book_id}", status_code=204)
def delete_book(book_id: UUID, db: Session = Depends(get_db)):
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    active = db.query(Loan).filter(Loan.book_id == book_id, Loan.returned_at.is_(None)).count()
    if active:
        raise HTTPException(status_code=409, detail="Book has active loans; return them first")

    # Remove returned-loan history before deleting the book; book_id is NOT NULL
    # so SQLAlchemy cannot nullify it and the DB FK would block the delete otherwise.
    db.query(Loan).filter(Loan.book_id == book_id).delete()
    db.delete(book)
    db.commit()
