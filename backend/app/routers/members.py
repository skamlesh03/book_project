from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Member
from app.schemas import MemberCreate, MemberResponse, MemberUpdate

router = APIRouter(prefix="/members", tags=["members"])


@router.post("", response_model=MemberResponse, status_code=201)
def create_member(body: MemberCreate, db: Session = Depends(get_db)):
    existing = db.query(Member).filter(Member.email == body.email).first()
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    member = Member(**body.model_dump())
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.get("", response_model=List[MemberResponse])
def list_members(db: Session = Depends(get_db)):
    return db.query(Member).order_by(Member.name).all()


@router.get("/{member_id}", response_model=MemberResponse)
def get_member(member_id: UUID, db: Session = Depends(get_db)):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    return member


@router.put("/{member_id}", response_model=MemberResponse)
def update_member(member_id: UUID, body: MemberUpdate, db: Session = Depends(get_db)):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    data = body.model_dump(exclude_unset=True)
    if "email" in data:
        clash = (
            db.query(Member)
            .filter(Member.email == data["email"], Member.id != member_id)
            .first()
        )
        if clash:
            raise HTTPException(status_code=409, detail="Email already in use by another member")

    for field, value in data.items():
        setattr(member, field, value)

    db.commit()
    db.refresh(member)
    return member
