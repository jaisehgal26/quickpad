from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.models import BurnStatus, Note, NoteAccessSession, NoteVersion, YjsUpdate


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

    async def cleanup_burned_notes(self) -> int:
        now = datetime.now(UTC)
        grace = timedelta(seconds=settings.burn_grace_period_seconds)
        result = await self.db.execute(
            select(Note).where(
                Note.burn_status == BurnStatus.TRIGGERED,
                Note.deleted_at.is_(None),
            )
        )
        count = 0
        for note in result.scalars():
            if note.updated_at.replace(tzinfo=UTC) + grace <= now:
                note.burn_status = BurnStatus.COMPLETED
                note.deleted_at = now
                note.content_snapshot = None
                await self.db.execute(delete(YjsUpdate).where(YjsUpdate.note_id == note.id))
                await self.db.execute(delete(NoteVersion).where(NoteVersion.note_id == note.id))
                count += 1
        return count

    async def cleanup_stale_sessions(self) -> int:
        now = datetime.now(UTC)
        result = await self.db.execute(
            delete(NoteAccessSession).where(NoteAccessSession.expires_at < now)
        )
        return result.rowcount or 0
