from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class NoteCreate(BaseModel):
    custom_slug: str | None = None
    title: str = "Untitled"


class NoteUpdate(BaseModel):
    title: str | None = Field(None, max_length=200)


class NoteResponse(BaseModel):
    id: UUID
    slug: str
    title: str
    is_read_only: bool
    is_password_protected: bool
    expires_at: datetime | None
    created_at: datetime
    updated_at: datetime
    content: str | None = None

    model_config = {"from_attributes": True}


class ReadonlyNoteResponse(BaseModel):
    """What a read-only link reveals. Deliberately has no slug or id."""

    title: str
    expires_at: datetime | None
    updated_at: datetime


class NoteCreateResponse(BaseModel):
    note: NoteResponse
    url: str


class SlugAvailabilityResponse(BaseModel):
    slug: str
    available: bool
    reason: str | None = None
    message: str | None = None


class UnlockRequest(BaseModel):
    password: str


class UnlockResponse(BaseModel):
    access_token: str
    permission: str
    expires_at: datetime


class PasswordUpdate(BaseModel):
    password: str


class PermissionsUpdate(BaseModel):
    is_read_only: bool


class ExpirationUpdate(BaseModel):
    expires_at: datetime | None


class ReadonlyLinkResponse(BaseModel):
    url: str
    token: str


class ErrorResponse(BaseModel):
    detail: str
