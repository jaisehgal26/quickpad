from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_token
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
            if not access_token_payload:
                raise NoteUnavailableError("Authentication required")
            return AccessContext(permission="read_write")

        if readonly_token and note.readonly_token_hash:
            if hash_token(readonly_token) == note.readonly_token_hash:
                return AccessContext(permission="read_only")

        return AccessContext(permission="read_write")
