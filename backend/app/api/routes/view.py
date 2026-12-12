from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from app.api.dependencies import get_note_service
from app.schemas.note import ReadonlyNoteResponse
from app.services.note_service import NoteService, NoteUnavailableError

router = APIRouter(prefix="/api/view", tags=["view"])


@router.get("/{token}", response_model=ReadonlyNoteResponse)
async def get_note_by_readonly_token(
    token: str,
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    """Metadata for a read-only link. The link's token is the only thing identifying the
    note, and the response never includes the slug (the edit key)."""
    note = await note_service.get_by_readonly_token(token)
    if not note:
        raise HTTPException(status_code=404, detail="Note not available")
    try:
        note_service._check_available(note)
    except NoteUnavailableError:
        raise HTTPException(status_code=410, detail="Note not available") from None
    return ReadonlyNoteResponse(
        title=note.title, expires_at=note.expires_at, updated_at=note.updated_at
    )
