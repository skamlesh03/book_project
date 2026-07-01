from datetime import date, datetime, timedelta, timezone
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Book, Loan, Member
from app.schemas import LoanCreate, LoanResponse

router = APIRouter(tags=["loans"])

LOAN_PERIOD_DAYS = 14


def _load_loan(loan_id: UUID, db: Session) -> Loan:
    loan = (
        db.query(Loan)
        .options(joinedload(Loan.book), joinedload(Loan.member))
        .filter(Loan.id == loan_id)
        .first()
    )
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan


@router.post("/loans", response_model=LoanResponse, status_code=201)
def borrow_book(body: LoanCreate, db: Session = Depends(get_db)):
    book = db.query(Book).filter(Book.id == body.book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    member = db.query(Member).filter(Member.id == body.member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    if not member.is_active:
        raise HTTPException(status_code=400, detail="Member account is inactive")

    if book.available_copies < 1:
        raise HTTPException(status_code=409, detail="No copies of this book are available")

    loan = Loan(
        book_id=body.book_id,
        member_id=body.member_id,
        due_date=date.today() + timedelta(days=LOAN_PERIOD_DAYS),
    )
    book.available_copies -= 1
    db.add(loan)
    db.commit()
    db.refresh(loan)
    return _load_loan(loan.id, db)


@router.put("/loans/{loan_id}/return", response_model=LoanResponse)
def return_book(loan_id: UUID, db: Session = Depends(get_db)):
    loan = _load_loan(loan_id, db)

    if loan.returned_at is not None:
        raise HTTPException(status_code=400, detail="Book has already been returned")

    loan.returned_at = datetime.now(timezone.utc)
    loan.book.available_copies += 1
    db.commit()
    db.refresh(loan)
    return _load_loan(loan.id, db)


@router.get("/loans", response_model=List[LoanResponse])
def list_loans(
    member_id: Optional[UUID] = Query(None),
    status: Optional[str] = Query(None, pattern="^(active|returned)$"),
    db: Session = Depends(get_db),
):
    q = db.query(Loan).options(joinedload(Loan.book), joinedload(Loan.member))

    if member_id:
        q = q.filter(Loan.member_id == member_id)
    if status == "active":
        q = q.filter(Loan.returned_at.is_(None))
    elif status == "returned":
        q = q.filter(Loan.returned_at.isnot(None))

    return q.order_by(Loan.borrowed_at.desc()).all()


@router.get("/members/{member_id}/loans", response_model=List[LoanResponse])
def member_loans(member_id: UUID, db: Session = Depends(get_db)):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    return (
        db.query(Loan)
        .options(joinedload(Loan.book), joinedload(Loan.member))
        .filter(Loan.member_id == member_id)
        .order_by(Loan.borrowed_at.desc())
        .all()
    )
