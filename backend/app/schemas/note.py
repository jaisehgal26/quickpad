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
    burn_after_reading: bool
    burn_status: str
    created_at: datetime
    updated_at: datetime
    content: str | None = None

    model_config = {"from_attributes": True}


class NoteCreateResponse(BaseModel):
    note: NoteResponse
    management_token: str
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


class PasswordUpdate(BaseModel):
    password: str


class PermissionsUpdate(BaseModel):
    is_read_only: bool


class ExpirationUpdate(BaseModel):
    expires_at: datetime | None


class BurnAfterReadingUpdate(BaseModel):
    enabled: bool


class ReadonlyLinkResponse(BaseModel):
    url: str
    token: str


class VersionResponse(BaseModel):
    id: UUID
    version_number: int
    title: str
    content: str
    created_at: datetime
    created_by_session: str | None

    model_config = {"from_attributes": True}


class VersionListResponse(BaseModel):
    versions: list[VersionResponse]


class ErrorResponse(BaseModel):
    detail: str
