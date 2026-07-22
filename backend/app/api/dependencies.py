from typing import Annotated

from fastapi import Depends, Header, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.rate_limit import check_rate_limit
from app.core.security import decode_access_token, hash_token
from app.db.session import get_db
from app.services.access_service import AccessContext, AccessService
from app.services.note_service import NoteNotFoundError, NoteService, NoteUnavailableError


async def get_note_service(db: Annotated[AsyncSession, Depends(get_db)]) -> NoteService:
    return NoteService(db)


async def get_access_service(db: Annotated[AsyncSession, Depends(get_db)]) -> AccessService:
    return AccessService(db)


def get_management_token(
    x_management_token: Annotated[str | None, Header()] = None,
) -> str | None:
    return x_management_token


def get_access_token(
    authorization: Annotated[str | None, Header()] = None,
) -> dict | None:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization[7:]
    return decode_access_token(token)


async def resolve_note_access(
    slug: str,
    db: Annotated[AsyncSession, Depends(get_db)],
    management_token: Annotated[str | None, Depends(get_management_token)] = None,
    access_payload: Annotated[dict | None, Depends(get_access_token)] = None,
    readonly_token: Annotated[str | None, Query(alias="readonly_token")] = None,
    content_access: bool = False,
) -> tuple:
    note_service = NoteService(db)
    access_service = AccessService(db)
    try:
        note = await note_service.get_note_for_access(slug, content_access=content_access)
    except NoteNotFoundError:
        raise HTTPException(status_code=404, detail="Note not available") from None
    except NoteUnavailableError as e:
        raise HTTPException(status_code=410, detail="Note not available") from e

    try:
        access = access_service.resolve_access(
            note,
            management_token=management_token,
            access_token_payload=access_payload,
            readonly_token=readonly_token,
        )
    except NoteUnavailableError:
        raise HTTPException(status_code=401, detail="Authentication required") from None

    if content_access:
        await access_service.handle_burn_on_access(note, access, content_access=True)

    return note, access


async def resolve_note_content_access(
    slug: str,
    db: Annotated[AsyncSession, Depends(get_db)],
    management_token: Annotated[str | None, Depends(get_management_token)] = None,
    access_payload: Annotated[dict | None, Depends(get_access_token)] = None,
    readonly_token: Annotated[str | None, Query(alias="readonly_token")] = None,
) -> tuple:
    return await resolve_note_access(
        slug=slug,
        db=db,
        management_token=management_token,
        access_payload=access_payload,
        readonly_token=readonly_token,
        content_access=True,
    )


async def require_management(
    slug: str,
    db: Annotated[AsyncSession, Depends(get_db)],
    management_token: Annotated[str | None, Depends(get_management_token)] = None,
) -> tuple:
    note_service = NoteService(db)
    note = await note_service.get_by_slug(slug)
    if not note or note.deleted_at:
        raise HTTPException(status_code=404, detail="Note not available")
    if not management_token or hash_token(management_token) != note.management_token_hash:
        raise HTTPException(status_code=403, detail="Insufficient permission")
    return note, AccessContext(permission="read_write", is_management=True)


async def rate_limit_create(request_key: str = "create") -> None:
    allowed = await check_rate_limit(f"rl:create:{request_key}", 20, 60)
    if not allowed:
        raise HTTPException(status_code=429, detail="Too many requests")
