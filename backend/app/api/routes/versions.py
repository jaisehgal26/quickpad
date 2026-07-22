from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.api.dependencies import get_note_service, require_management, resolve_note_access
from app.schemas.note import VersionListResponse, VersionResponse
from app.services.note_service import NoteService
from app.api.dependencies import get_note_service

router = APIRouter(prefix="/api/notes", tags=["versions"])


@router.get("/{slug}/versions", response_model=VersionListResponse)
async def list_versions(
    resolved: Annotated[tuple, Depends(resolve_note_access)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, access = resolved
    if note.is_password_protected and not access.can_manage:
        raise HTTPException(status_code=401, detail="Authentication required")
    versions = await note_service.get_versions(note.id)
    return VersionListResponse(
        versions=[VersionResponse.model_validate(v) for v in versions]
    )


@router.get("/{slug}/versions/{version_id}", response_model=VersionResponse)
async def get_version(
    version_id: UUID,
    resolved: Annotated[tuple, Depends(resolve_note_access)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, access = resolved
    if note.is_password_protected and not access.can_manage:
        raise HTTPException(status_code=401, detail="Authentication required")
    version = await note_service.get_version(note.id, version_id)
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
    return VersionResponse.model_validate(version)


@router.post("/{slug}/versions/{version_id}/restore", response_model=VersionResponse)
async def restore_version(
    version_id: UUID,
    managed: Annotated[tuple, Depends(require_management)],
    note_service: Annotated[NoteService, Depends(get_note_service)],
):
    note, _ = managed
    version = await note_service.get_version(note.id, version_id)
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
    await note_service.restore_version(note, version)
    return VersionResponse.model_validate(version)
