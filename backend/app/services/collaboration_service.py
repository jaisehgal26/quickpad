from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.models import Note, YjsUpdate


class CollaborationService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_document_parts(self, note: Note) -> tuple[bytes | None, list[bytes]]:
        """Return the stored snapshot (if any) and each pending Yjs update separately.

        Updates must stay separate: a Yjs update is a self-delimiting binary structure, so
        concatenating several of them into one blob makes a decoder read only the first
        and silently drop the rest.
        """
        result = await self.db.execute(
            select(YjsUpdate)
            .where(YjsUpdate.note_id == note.id)
            .order_by(YjsUpdate.sequence_number.asc())
        )
        return note.content_snapshot or None, [u.update_data for u in result.scalars()]

    async def apply_update(self, note: Note, update_data: bytes) -> int:
        return await self.apply_updates(note, [update_data])

    async def apply_updates(self, note: Note, updates: list[bytes]) -> int:
        """Append updates in order. They are flushed together by the caller's commit.

        There is deliberately no per-update row count: compaction is disabled (see
        compact_from_updates), so counting only added a database round trip per keystroke.
        """
        for update_data in updates:
            if len(update_data) > settings.max_note_size_bytes:
                raise ValueError("Update too large")
        for update_data in updates:
            note.yjs_sequence += 1
            self.db.add(
                YjsUpdate(
                    note_id=note.id,
                    update_data=update_data,
                    sequence_number=note.yjs_sequence,
                )
            )
        return note.yjs_sequence

    async def compact_from_updates(self, note: Note) -> None:
        """Intentionally a no-op.

        Compaction needs a real Yjs merge (Y.mergeUpdates). The previous version joined the
        raw bytes and deleted the originals, which corrupted the note once 100 updates
        accumulated. Until a Yjs library is available on the server, keep every update.
        """
        return None

    async def set_snapshot(self, note: Note, snapshot: bytes) -> None:
        if len(snapshot) > settings.max_note_size_bytes:
            raise ValueError("Snapshot too large")
        note.content_snapshot = snapshot
        await self.db.execute(delete(YjsUpdate).where(YjsUpdate.note_id == note.id))
