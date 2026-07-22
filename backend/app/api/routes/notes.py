from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import (
    get_access_token,
    get_management_token,
    get_note_service,
    rate_limit_create,
    require_management,
    resolve_note_content_access,
    resolve_note_access,
)
from app.core.config import settings
from app.utils.urls import note_url
from app.core.rate_limit import check_rate_limit
from app.core.security import create_access_token
from app.db.session import get_db
from app.schemas.note import (
    BurnAfterReadingUpdate,
    ErrorResponse,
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

router = APIRouter(prefix="/api/notes", tags=["notes"])


def _note_response(note, content: str | None = None) -> NoteResponse:
    return NoteResponse(
        id=note.id,
        slug=note.slug,
        title=note.title,
        is_read_only=note.is_read_only,
        is_password_protected=note.is_password_protected,
        expires_at=note.expires_at,
        burn_after_reading=note.burn_after_reading,
        burn_status=note.burn_status.value,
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
        note, management_token = await note_service.create_note(
            custom_slug=data.custom_slug, title=data.title
        )
    except SlugValidationError as e:
        raise HTTPException(status_code=422, detail=e.message) from e
    except SlugConflictError:
        raise HTTPException(status_code=409, detail="This URL is already taken") from None

    url = note_url(note.slug, settings.frontend_url)
    return NoteCreateResponse(
        note=_note_response(note),
        management_token=management_token,
        url=url,
    )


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
    access_payload: Annotated[dict | None, Depends(get_access_token)] = None,
    management_token: Annotated[str | None, Depends(get_management_token)] = None,
):
    from app.core.security import hash_token

    note, access = resolved
    if note.is_password_protected and not access.can_manage:
        if not access_payload and not management_token:
            raise HTTPException(status_code=401, detail="Authentication required")
        if management_token and hash_token(management_token) != note.management_token_hash:
            if not access_payload:
                raise HTTPException(status_code=401, detail="Authentication required")
    content = note_service.content_from_snapshot(note)
    return _note_response(note, content=content)


@router.patch("/{slug}", response_model=NoteResponse)
async def update_note(
    slug: str,
    data: NoteUpdate,
    resolved: Annotated[tuple, Depends(resolve_note_access)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, access = resolved
    if not access.can_write and not access.can_manage:
        raise HTTPException(status_code=403, detail="Read only")
    if data.title is not None:
        await note_service.update_title(note, data.title)
    return _note_response(note, content=note_service.content_from_snapshot(note))


@router.delete("/{slug}", status_code=204)
async def delete_note(
    managed: Annotated[tuple, Depends(require_management)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = managed
    await note_service.delete_note(note)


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

    permission = "read_only" if note.is_read_only else "read_write"
    token = create_access_token(str(note.id), permission)
    return UnlockResponse(access_token=token, permission=permission)


@router.put("/{slug}/password", status_code=204)
async def set_password(
    slug: str,
    data: PasswordUpdate,
    managed: Annotated[tuple, Depends(require_management)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = managed
    await note_service.set_password(note, data.password)


@router.delete("/{slug}/password", status_code=204)
async def remove_password(
    managed: Annotated[tuple, Depends(require_management)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = managed
    await note_service.remove_password(note)


@router.put("/{slug}/permissions", response_model=NoteResponse)
async def update_permissions(
    data: PermissionsUpdate,
    managed: Annotated[tuple, Depends(require_management)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = managed
    await note_service.set_read_only(note, data.is_read_only)
    return _note_response(note)


@router.put("/{slug}/expiration", response_model=NoteResponse)
async def update_expiration(
    data: ExpirationUpdate,
    managed: Annotated[tuple, Depends(require_management)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = managed
    await note_service.set_expiration(note, data.expires_at)
    return _note_response(note)


@router.put("/{slug}/burn-after-reading", response_model=NoteResponse)
async def update_burn(
    data: BurnAfterReadingUpdate,
    managed: Annotated[tuple, Depends(require_management)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = managed
    await note_service.set_burn_after_reading(note, data.enabled)
    return _note_response(note)


@router.post("/{slug}/readonly-link", response_model=ReadonlyLinkResponse)
async def create_readonly_link(
    managed: Annotated[tuple, Depends(require_management)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = managed
    token, path = await note_service.generate_readonly_link(note)
    return ReadonlyLinkResponse(
        url=f"{settings.frontend_url}{path}",
        token=token,
    )
