from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.models import Note, YjsUpdate


class CollaborationService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_document_state(self, note: Note) -> bytes:
        """Return snapshot plus all pending incremental updates merged as raw bytes."""
        result = await self.db.execute(
            select(YjsUpdate)
            .where(YjsUpdate.note_id == note.id)
            .order_by(YjsUpdate.sequence_number.asc())
        )
        updates = list(result.scalars())
        if not updates and note.content_snapshot:
            return note.content_snapshot
        if not updates:
            return b""
        # Client applies snapshot then updates; send snapshot prefix marker
        if note.content_snapshot:
            return note.content_snapshot + b"||" + b"".join(u.update_data for u in updates)
        return b"".join(u.update_data for u in updates)

    async def apply_update(self, note: Note, update_data: bytes) -> int:
        if len(update_data) > settings.max_note_size_bytes:
            raise ValueError("Update too large")

        note.yjs_sequence += 1
        seq = note.yjs_sequence
        self.db.add(
            YjsUpdate(
                note_id=note.id,
                update_data=update_data,
                sequence_number=seq,
            )
        )

        count_result = await self.db.execute(
            select(func.count())
            .select_from(YjsUpdate)
            .where(YjsUpdate.note_id == note.id)
        )
        if (count_result.scalar_one() or 0) >= settings.yjs_compaction_threshold:
            await self.compact_from_updates(note)
        return seq

    async def compact_from_updates(self, note: Note) -> None:
        """Merge pending updates into snapshot blob; cleared updates are replayed by clients via WS."""
        state = await self.get_document_state(note)
        note.content_snapshot = state
        await self.db.execute(delete(YjsUpdate).where(YjsUpdate.note_id == note.id))

    async def set_snapshot(self, note: Note, snapshot: bytes) -> None:
        if len(snapshot) > settings.max_note_size_bytes:
            raise ValueError("Snapshot too large")
        note.content_snapshot = snapshot
        await self.db.execute(delete(YjsUpdate).where(YjsUpdate.note_id == note.id))
