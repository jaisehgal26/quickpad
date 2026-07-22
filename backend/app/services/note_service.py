from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import (
    generate_management_token,
    generate_readonly_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.db.models import BurnStatus, Note, NoteVersion
from app.utils.slug import generate_random_slug, slug_unavailability_reason, validate_custom_slug
from app.utils.urls import note_readonly_path


class NoteNotFoundError(Exception):
    pass


class NoteUnavailableError(Exception):
    pass


class SlugConflictError(Exception):
    pass


class SlugValidationError(Exception):
    def __init__(self, message: str) -> None:
        self.message = message
        super().__init__(message)


class NoteService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_by_slug(self, slug: str, *, for_update: bool = False) -> Note | None:
        query = select(Note).where(Note.slug == slug, Note.deleted_at.is_(None))
        if for_update:
            query = query.with_for_update()
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    def _check_available(self, note: Note) -> None:
        if note.deleted_at is not None:
            raise NoteUnavailableError("Note is not available")
        if note.expires_at and note.expires_at.replace(tzinfo=UTC) <= datetime.now(UTC):
            raise NoteUnavailableError("Note has expired")
        if note.burn_status == BurnStatus.COMPLETED:
            raise NoteUnavailableError("Note is not available")

    async def create_note(self, custom_slug: str | None = None, title: str = "Untitled") -> tuple[Note, str]:
        management_token = generate_management_token()
        slug = custom_slug.strip().lower() if custom_slug else generate_random_slug()

        if custom_slug:
            error = validate_custom_slug(slug)
            if error:
                raise SlugValidationError(error)
            existing = await self.get_by_slug(slug)
            if existing:
                raise SlugConflictError("This URL is already taken")

        note = Note(
            slug=slug,
            title=title[: settings.max_title_length],
            management_token_hash=hash_token(management_token),
            content_snapshot=b"",
        )
        self.db.add(note)
        await self.db.flush()
        return note, management_token

    async def check_slug_availability(self, slug: str) -> tuple[bool, str | None, str | None]:
        slug = slug.strip().lower()
        blocked = slug_unavailability_reason(slug)
        if blocked:
            reason, message = blocked
            return False, reason, message
        existing = await self.get_by_slug(slug)
        if existing:
            return False, "taken", "This URL is already taken"
        return True, None, None

    async def get_note_for_access(
        self, slug: str, *, content_access: bool = False
    ) -> Note:
        note = await self.get_by_slug(slug)
        if not note:
            raise NoteNotFoundError()
        self._check_available(note)
        note.last_accessed_at = datetime.now(UTC)
        return note

    async def update_title(self, note: Note, title: str) -> Note:
        note.title = title[: settings.max_title_length]
        note.updated_at = datetime.now(UTC)
        return note

    async def set_password(self, note: Note, password: str) -> None:
        note.password_hash = hash_password(password)
        note.is_password_protected = True

    async def remove_password(self, note: Note) -> None:
        note.password_hash = None
        note.is_password_protected = False

    async def verify_note_password(self, note: Note, password: str) -> bool:
        if not note.is_password_protected or not note.password_hash:
            return False
        return verify_password(password, note.password_hash)

    async def set_read_only(self, note: Note, is_read_only: bool) -> Note:
        note.is_read_only = is_read_only
        return note

    async def set_expiration(self, note: Note, expires_at: datetime | None) -> Note:
        note.expires_at = expires_at
        return note

    async def set_burn_after_reading(self, note: Note, enabled: bool) -> Note:
        note.burn_after_reading = enabled
        note.burn_status = BurnStatus.ARMED if enabled else BurnStatus.DISABLED
        return note

    async def generate_readonly_link(self, note: Note) -> tuple[str, str]:
        token = generate_readonly_token()
        note.readonly_token_hash = hash_token(token)
        return token, note_readonly_path(note.slug, token)

    async def delete_note(self, note: Note) -> None:
        note.deleted_at = datetime.now(UTC)

    def content_from_snapshot(self, note: Note) -> str:
        if note.content_snapshot:
            try:
                return note.content_snapshot.decode("utf-8")
            except UnicodeDecodeError:
                return ""
        return ""

    async def maybe_create_version(self, note: Note, content: str, session_id: str | None) -> None:
        now = datetime.now(UTC)
        if note.last_version_snapshot_at:
            elapsed = (now - note.last_version_snapshot_at.replace(tzinfo=UTC)).total_seconds()
            if elapsed < 300:
                return

        count_result = await self.db.execute(
            select(func.count()).select_from(NoteVersion).where(NoteVersion.note_id == note.id)
        )
        count = count_result.scalar() or 0

        version = NoteVersion(
            note_id=note.id,
            title=note.title,
            content=content,
            version_number=note.version,
            created_by_session=session_id,
        )
        self.db.add(version)
        note.version += 1
        note.last_version_snapshot_at = now

        if count >= settings.version_retention_limit:
            oldest = await self.db.execute(
                select(NoteVersion)
                .where(NoteVersion.note_id == note.id)
                .order_by(NoteVersion.created_at.asc())
                .limit(count - settings.version_retention_limit + 1)
            )
            for old in oldest.scalars():
                await self.db.delete(old)

    async def get_versions(self, note_id: UUID) -> list[NoteVersion]:
        result = await self.db.execute(
            select(NoteVersion)
            .where(NoteVersion.note_id == note_id)
            .order_by(NoteVersion.version_number.desc())
        )
        return list(result.scalars())

    async def get_version(self, note_id: UUID, version_id: UUID) -> NoteVersion | None:
        result = await self.db.execute(
            select(NoteVersion).where(
                NoteVersion.note_id == note_id, NoteVersion.id == version_id
            )
        )
        return result.scalar_one_or_none()

    async def restore_version(self, note: Note, version: NoteVersion) -> None:
        await self.maybe_create_version(note, version.content, None)
        note.title = version.title
        note.content_snapshot = version.content.encode("utf-8")
        note.updated_at = datetime.now(UTC)
