from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import (
    get_note_service,
    rate_limit_create,
    require_write_access,
    resolve_note_content_access,
    resolve_note_access,
)
from app.core.config import settings
from app.utils.urls import note_url
from app.core.rate_limit import check_rate_limit
from app.core.security import create_access_token
from app.db.session import get_db
from app.schemas.note import (
    ExpirationUpdate,
    NoteCreate,
    NoteCreateResponse,
    NoteResponse,
    NoteUpdate,
    PasswordUpdate,
    PermissionsUpdate,
    ReadonlyLinkResponse,
    SlugAvailabilityResponse,
    UnlockRequest,
    UnlockResponse,
)
from app.services.note_service import (
    NoteNotFoundError,
    NoteService,
    NoteUnavailableError,
    SlugConflictError,
    SlugValidationError,
)
from app.websocket.manager import manager

router = APIRouter(prefix="/api/notes", tags=["notes"])


def _note_response(note, content: str | None = None) -> NoteResponse:
    return NoteResponse(
        id=note.id,
        slug=note.slug,
        title=note.title,
        is_read_only=note.is_read_only,
        is_password_protected=note.is_password_protected,
        expires_at=note.expires_at,
        created_at=note.created_at,
        updated_at=note.updated_at,
        content=content,
    )


@router.post("", response_model=NoteCreateResponse, status_code=201)
async def create_note(
    data: NoteCreate,
    _: Annotated[None, Depends(rate_limit_create)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    try:
        note = await note_service.create_note(custom_slug=data.custom_slug, title=data.title)
    except SlugValidationError as e:
        raise HTTPException(status_code=422, detail=e.message) from e
    except SlugConflictError:
        raise HTTPException(status_code=409, detail="This URL is already taken") from None

    url = note_url(note.slug, settings.frontend_url)
    return NoteCreateResponse(note=_note_response(note), url=url)


@router.get("/{slug}/availability", response_model=SlugAvailabilityResponse)
async def check_availability(
    slug: str,
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    allowed = await check_rate_limit(f"rl:slug:{slug}", 30, 60)
    if not allowed:
        raise HTTPException(status_code=429, detail="Too many requests")
    available, reason, message = await note_service.check_slug_availability(slug)
    return SlugAvailabilityResponse(
        slug=slug.lower(),
        available=available,
        reason=reason,
        message=message,
    )


@router.get("/{slug}", response_model=NoteResponse)
async def get_note(
    resolved: Annotated[tuple, Depends(resolve_note_content_access)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _access = resolved
    # The stored snapshot is binary Yjs state, not text. The document text arrives over
    # the WebSocket, so the REST response does not pretend to carry it.
    return _note_response(note)


@router.patch("/{slug}", response_model=NoteResponse)
async def update_note(
    data: NoteUpdate,
    resolved: Annotated[tuple, Depends(require_write_access)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _access = resolved
    if data.title is not None:
        await note_service.update_title(note, data.title)
    return _note_response(note)


@router.delete("/{slug}", status_code=204)
async def delete_note(
    resolved: Annotated[tuple, Depends(require_write_access)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = resolved
    await note_service.delete_note(note)
    await manager.notify_note_deleted(note.slug)


@router.post("/{slug}/unlock", response_model=UnlockResponse)
async def unlock_note(
    slug: str,
    data: UnlockRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    allowed = await check_rate_limit(
        f"rl:pwd:{slug}", settings.password_attempt_limit, settings.password_attempt_window_seconds
    )
    if not allowed:
        raise HTTPException(status_code=429, detail="Too many attempts")

    note = await note_service.get_by_slug(slug)
    if not note or note.deleted_at:
        raise HTTPException(status_code=404, detail="Note not available")
    if not note.is_password_protected:
        raise HTTPException(status_code=400, detail="Note is not password protected")

    if not await note_service.verify_note_password(note, data.password):
        raise HTTPException(status_code=401, detail="Incorrect password")

    token, expires_at = create_access_token(str(note.id))
    return UnlockResponse(access_token=token, permission="read_write", expires_at=expires_at)


@router.put("/{slug}/password", status_code=204)
async def set_password(
    data: PasswordUpdate,
    resolved: Annotated[tuple, Depends(require_write_access)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = resolved
    if note.is_password_protected:
        raise HTTPException(status_code=400, detail="Note already has a password")
    await note_service.set_password(note, data.password)


@router.delete("/{slug}/password", status_code=204)
async def remove_password(
    slug: str,
    data: UnlockRequest,
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note = await note_service.get_by_slug(slug)
    if not note or note.deleted_at:
        raise HTTPException(status_code=404, detail="Note not available")
    if not note.is_password_protected:
        raise HTTPException(status_code=400, detail="Note is not password protected")
    if not await note_service.verify_note_password(note, data.password):
        raise HTTPException(status_code=401, detail="Incorrect password")
    await note_service.remove_password(note)


@router.put("/{slug}/permissions", response_model=NoteResponse)
async def update_permissions(
    data: PermissionsUpdate,
    resolved: Annotated[tuple, Depends(require_write_access)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = resolved
    await note_service.set_read_only(note, data.is_read_only)
    return _note_response(note)


@router.put("/{slug}/expiration", response_model=NoteResponse)
async def update_expiration(
    data: ExpirationUpdate,
    resolved: Annotated[tuple, Depends(require_write_access)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = resolved
    await note_service.set_expiration(note, data.expires_at)
    return _note_response(note)


@router.post("/{slug}/readonly-link", response_model=ReadonlyLinkResponse)
async def create_readonly_link(
    resolved: Annotated[tuple, Depends(require_write_access)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = resolved
    token, path = await note_service.generate_readonly_link(note)
    return ReadonlyLinkResponse(
        url=f"{settings.frontend_url}{path}",
        token=token,
    )
