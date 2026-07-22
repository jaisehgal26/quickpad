from typing import Annotated

from fastapi import Depends, Header, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limit import check_rate_limit
from app.core.security import decode_access_token
from app.db.session import get_db
from app.services.access_service import AccessContext, AccessService
from app.services.note_service import NoteNotFoundError, NoteService, NoteUnavailableError


async def get_note_service(db: Annotated[AsyncSession, Depends(get_db)]) -> NoteService:
    return NoteService(db)


async def get_access_service(db: Annotated[AsyncSession, Depends(get_db)]) -> AccessService:
    return AccessService(db)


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
    access_payload: Annotated[dict | None, Depends(get_access_token)] = None,
    readonly_token: Annotated[str | None, Query(alias="readonly_token")] = None,
) -> tuple:
    note_service = NoteService(db)
    access_service = AccessService(db)
    try:
        note = await note_service.get_note_for_access(slug)
    except NoteNotFoundError:
        raise HTTPException(status_code=404, detail="Note not available") from None
    except NoteUnavailableError as e:
        raise HTTPException(status_code=410, detail="Note not available") from e

    try:
        access = access_service.resolve_access(
            note,
            access_token_payload=access_payload,
            readonly_token=readonly_token,
        )
    except NoteUnavailableError:
        raise HTTPException(status_code=401, detail="Authentication required") from None

    return note, access


async def resolve_note_content_access(
    slug: str,
    db: Annotated[AsyncSession, Depends(get_db)],
    access_payload: Annotated[dict | None, Depends(get_access_token)] = None,
    readonly_token: Annotated[str | None, Query(alias="readonly_token")] = None,
) -> tuple:
    return await resolve_note_access(
        slug=slug,
        db=db,
        access_payload=access_payload,
        readonly_token=readonly_token,
    )


async def require_write_access(
    resolved: Annotated[tuple, Depends(resolve_note_access)],
) -> tuple:
    note, access = resolved
    if not access.can_write:
        raise HTTPException(status_code=403, detail="Read only")
    return note, access


async def rate_limit_create(request_key: str = "create") -> None:
    allowed = await check_rate_limit(f"rl:create:{request_key}", 20, 60)
    if not allowed:
        raise HTTPException(status_code=429, detail="Too many requests")
