from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import (
    generate_readonly_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.db.models import Note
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

    async def get_by_readonly_token(self, token: str) -> Note | None:
        result = await self.db.execute(
            select(Note).where(
                Note.readonly_token_hash == hash_token(token),
                Note.deleted_at.is_(None),
            )
        )
        return result.scalar_one_or_none()

    def _check_available(self, note: Note) -> None:
        if note.deleted_at is not None:
            raise NoteUnavailableError("Note is not available")
        if note.expires_at and note.expires_at.replace(tzinfo=UTC) <= datetime.now(UTC):
            raise NoteUnavailableError("Note has expired")

    async def create_note(self, custom_slug: str | None = None, title: str = "Untitled") -> Note:
        slug = custom_slug.strip().lower() if custom_slug else generate_random_slug()

        if custom_slug:
            error = validate_custom_slug(slug)
            if error:
                raise SlugValidationError(error)
            existing = await self.get_by_slug(slug)
            if existing:
                raise SlugConflictError("This URL is already taken")
            await self._free_deleted_slug(slug)

        note = Note(
            slug=slug,
            title=title[: settings.max_title_length],
            content_snapshot=b"",
        )
        self.db.add(note)
        await self.db.flush()
        return note

    async def _free_deleted_slug(self, slug: str) -> None:
        """A deleted note keeps its row, but slugs are unique, so its slug has to change first."""
        result = await self.db.execute(
            select(Note).where(Note.slug == slug, Note.deleted_at.is_not(None))
        )
        deleted = result.scalar_one_or_none()
        if deleted:
            # No address can start with "~", so nobody can open or claim this one.
            deleted.slug = f"~{deleted.id.hex}"
            await self.db.flush()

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

    async def generate_readonly_link(self, note: Note) -> tuple[str, str]:
        token = generate_readonly_token()
        note.readonly_token_hash = hash_token(token)
        return token, note_readonly_path(token)

    async def delete_note(self, note: Note) -> None:
        note.deleted_at = datetime.now(UTC)
