from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Note
from app.services.note_service import NoteUnavailableError


class AccessContext:
    def __init__(
        self,
        permission: str = "read_write",
        session_id: str | None = None,
    ) -> None:
        self.permission = permission
        self.session_id = session_id

    @property
    def can_write(self) -> bool:
        return self.permission == "read_write"

    @property
    def is_read_only_context(self) -> bool:
        return self.permission == "read_only"


class AccessService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    def resolve_access(
        self,
        note: Note,
        *,
        access_token_payload: dict | None = None,
        readonly_token: str | None = None,
    ) -> AccessContext:
        if note.is_password_protected:
            # The unlock token must have been issued for *this* note, not any other one.
            if not access_token_payload or access_token_payload.get("sub") != str(note.id):
                raise NoteUnavailableError("Authentication required")
            return AccessContext(permission="read_write")

        if readonly_token:
            # A supplied read-only token never grants write access: a wrong, stale or
            # revoked token degrades to read-only instead of falling through to edit.
            return AccessContext(permission="read_only")

        return AccessContext(permission="read_write")
