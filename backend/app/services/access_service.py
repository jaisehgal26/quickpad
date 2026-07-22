from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_token
from app.db.models import BurnEvent, BurnStatus, Note
from app.services.note_service import NoteNotFoundError, NoteService, NoteUnavailableError


class AccessContext:
    def __init__(
        self,
        permission: str = "read_write",
        is_management: bool = False,
        session_id: str | None = None,
    ) -> None:
        self.permission = permission
        self.is_management = is_management
        self.session_id = session_id

    @property
    def can_write(self) -> bool:
        return self.permission == "read_write" and not self.is_read_only_context

    @property
    def is_read_only_context(self) -> bool:
        return self.permission == "read_only"

    @property
    def can_manage(self) -> bool:
        return self.is_management


class AccessService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.note_service = NoteService(db)

    def resolve_access(
        self,
        note: Note,
        *,
        management_token: str | None = None,
        access_token_payload: dict | None = None,
        readonly_token: str | None = None,
    ) -> AccessContext:
        if management_token and hash_token(management_token) == note.management_token_hash:
            return AccessContext(permission="read_write", is_management=True)

        if readonly_token and note.readonly_token_hash:
            if hash_token(readonly_token) == note.readonly_token_hash:
                return AccessContext(permission="read_only")

        if access_token_payload:
            perm = access_token_payload.get("permission", "read_write")
            if note.is_read_only:
                perm = "read_only"
            return AccessContext(permission=perm)

        if note.is_password_protected:
            raise NoteUnavailableError("Authentication required")

        perm = "read_only" if note.is_read_only else "read_write"
        return AccessContext(permission=perm)

    async def handle_burn_on_access(
        self, note: Note, access: AccessContext, *, content_access: bool
    ) -> None:
        if not content_access or not note.burn_after_reading:
            return
        if access.is_management:
            return
        if note.burn_status not in (BurnStatus.ARMED, BurnStatus.TRIGGERED):
            return

        locked = await self.note_service.get_by_slug(note.slug, for_update=True)
        if not locked:
            raise NoteNotFoundError()

        if locked.burn_status == BurnStatus.ARMED:
            locked.burn_status = BurnStatus.TRIGGERED
            event = BurnEvent(
                note_id=locked.id,
                triggered_by_session=access.session_id,
                status="triggered",
            )
            self.db.add(event)

    async def complete_burn(self, note: Note) -> None:
        note.burn_status = BurnStatus.COMPLETED
        note.deleted_at = datetime.now(UTC)
        note.content_snapshot = None
