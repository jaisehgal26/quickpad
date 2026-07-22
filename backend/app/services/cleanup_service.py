from datetime import UTC, datetime

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Note, NoteAccessSession


class CleanupService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def cleanup_expired_notes(self) -> int:
        now = datetime.now(UTC)
        result = await self.db.execute(
            select(Note).where(
                Note.deleted_at.is_(None),
                Note.expires_at.isnot(None),
                Note.expires_at <= now,
            )
        )
        count = 0
        for note in result.scalars():
            note.deleted_at = now
            count += 1
        return count

    async def cleanup_stale_sessions(self) -> int:
        now = datetime.now(UTC)
        result = await self.db.execute(
            delete(NoteAccessSession).where(NoteAccessSession.expires_at < now)
        )
        return result.rowcount or 0
