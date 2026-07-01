from datetime import date, datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator


# ── Books ──────────────────────────────────────────────────────────────────────

class BookCreate(BaseModel):
    title:          str = Field(..., min_length=1, max_length=255)
    author:         str = Field(..., min_length=1, max_length=255)
    isbn:           Optional[str] = Field(None, max_length=20)
    published_year: Optional[int] = Field(None, ge=1000, le=9999)
    total_copies:   int = Field(1, ge=1)

    @field_validator("total_copies")
    @classmethod
    def copies_positive(cls, v: int) -> int:
        if v < 1:
            raise ValueError("total_copies must be at least 1")
        return v


class BookUpdate(BaseModel):
    title:          Optional[str] = Field(None, min_length=1, max_length=255)
    author:         Optional[str] = Field(None, min_length=1, max_length=255)
    isbn:           Optional[str] = Field(None, max_length=20)
    published_year: Optional[int] = Field(None, ge=1000, le=9999)
    total_copies:   Optional[int] = Field(None, ge=1)


class BookResponse(BaseModel):
    id:               UUID
    title:            str
    author:           str
    isbn:             Optional[str]
    published_year:   Optional[int]
    total_copies:     int
    available_copies: int
    created_at:       datetime
    updated_at:       datetime

    model_config = {"from_attributes": True}


# ── Members ────────────────────────────────────────────────────────────────────

class MemberCreate(BaseModel):
    name:    str = Field(..., min_length=1, max_length=255)
    email:   EmailStr
    phone:   Optional[str] = Field(None, max_length=20)
    address: Optional[str] = None


class MemberUpdate(BaseModel):
    name:      Optional[str] = Field(None, min_length=1, max_length=255)
    email:     Optional[EmailStr] = None
    phone:     Optional[str] = Field(None, max_length=20)
    address:   Optional[str] = None
    is_active: Optional[bool] = None


class MemberResponse(BaseModel):
    id:         UUID
    name:       str
    email:      str
    phone:      Optional[str]
    address:    Optional[str]
    is_active:  bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Loans ──────────────────────────────────────────────────────────────────────

class LoanCreate(BaseModel):
    book_id:   UUID
    member_id: UUID


class LoanResponse(BaseModel):
    id:          UUID
    book_id:     UUID
    member_id:   UUID
    borrowed_at: datetime
    due_date:    date
    returned_at: Optional[datetime]
    created_at:  datetime
    book:        Optional[BookResponse] = None
    member:      Optional[MemberResponse] = None

    model_config = {"from_attributes": True}
