import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


def _now():
    return datetime.now(timezone.utc)


class Book(Base):
    __tablename__ = "books"

    id               = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title            = Column(String(255), nullable=False)
    author           = Column(String(255), nullable=False)
    isbn             = Column(String(20), unique=True, nullable=True)
    published_year   = Column(Integer, nullable=True)
    total_copies     = Column(Integer, nullable=False, default=1)
    available_copies = Column(Integer, nullable=False, default=1)
    created_at       = Column(DateTime(timezone=True), nullable=False, default=_now)
    updated_at       = Column(DateTime(timezone=True), nullable=False, default=_now, onupdate=_now)

    loans = relationship("Loan", back_populates="book")


class Member(Base):
    __tablename__ = "members"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name       = Column(String(255), nullable=False)
    email      = Column(String(255), nullable=False, unique=True)
    phone      = Column(String(20), nullable=True)
    address    = Column(Text, nullable=True)
    is_active  = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=_now, onupdate=_now)

    loans = relationship("Loan", back_populates="member")


class Loan(Base):
    __tablename__ = "loans"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    book_id     = Column(UUID(as_uuid=True), ForeignKey("books.id"), nullable=False)
    member_id   = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=False)
    borrowed_at = Column(DateTime(timezone=True), nullable=False, default=_now)
    due_date    = Column(Date, nullable=False)
    returned_at = Column(DateTime(timezone=True), nullable=True)
    created_at  = Column(DateTime(timezone=True), nullable=False, default=_now)

    book   = relationship("Book", back_populates="loans")
    member = relationship("Member", back_populates="loans")
