import asyncio
import json
from typing import Any

import redis.asyncio as aioredis
from fastapi import WebSocket, WebSocketDisconnect

from app.core.config import settings
from app.core.logging import logger
from app.core.rate_limit import get_redis
from app.core.security import decode_access_token
from app.db.session import async_session_factory
from app.services.access_service import AccessContext, AccessService
from app.services.collaboration_service import CollaborationService
from app.services.note_service import NoteNotFoundError, NoteService, NoteUnavailableError
from app.websocket.protocol import MessageType, parse_auth_message

_CONTROL_PREFIX = b"\x04"


class ConnectionManager:
    def __init__(self) -> None:
        self.local_connections: dict[str, dict[str, WebSocket]] = {}
        self._redis_task: asyncio.Task | None = None
        self._redis_pubsub = None

    async def connect(self, slug: str, session_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        if slug not in self.local_connections:
            self.local_connections[slug] = {}
        self.local_connections[slug][session_id] = websocket

    def disconnect(self, slug: str, session_id: str) -> None:
        if slug in self.local_connections:
            self.local_connections[slug].pop(session_id, None)
            if not self.local_connections[slug]:
                del self.local_connections[slug]

    async def broadcast_local(self, slug: str, data: bytes, exclude: str | None = None) -> None:
        connections = self.local_connections.get(slug, {})
        for sid, ws in list(connections.items()):
            if sid == exclude:
                continue
            try:
                await ws.send_bytes(data)
            except Exception:
                self.disconnect(slug, sid)

    async def broadcast_text_local(
        self, slug: str, text: str, exclude: str | None = None
    ) -> None:
        connections = self.local_connections.get(slug, {})
        for sid, ws in list(connections.items()):
            if sid == exclude:
                continue
            try:
                await ws.send_text(text)
            except Exception:
                self.disconnect(slug, sid)

    async def notify_note_deleted(self, slug: str) -> None:
        """Tell every open session for this note that it was deleted, then close connections."""
        message = json.dumps({"type": MessageType.NOTE_DELETED})
        connections = list(self.local_connections.get(slug, {}).items())
        for sid, ws in connections:
            try:
                await ws.send_text(message)
                await ws.close()
            except Exception:
                pass
        self.local_connections.pop(slug, None)
        await self.publish_redis(
            slug,
            json.dumps({"origin": "server"}).encode()
            + b"\x00"
            + _CONTROL_PREFIX
            + message.encode(),
        )

    async def publish_redis(self, slug: str, data: bytes) -> None:
        try:
            redis = await get_redis()
            await redis.publish(f"note:{slug}", data)
        except Exception:
            pass

    async def relay_from_redis(self, slug: str, data: bytes, origin: str) -> None:
        payload = json.dumps({"origin": origin}).encode() + b"\x00" + data
        await self.broadcast_local(slug, payload)

    async def start_redis_listener(self) -> None:
        try:
            redis = await get_redis()
            self._redis_pubsub = redis.pubsub()
            await self._redis_pubsub.psubscribe("note:*")

            async def listen() -> None:
                if not self._redis_pubsub:
                    return
                async for message in self._redis_pubsub.listen():
                    if message["type"] != "pmessage":
                        continue
                    channel = message["channel"]
                    slug = channel.split(":", 1)[1]
                    raw = message["data"]
                    if isinstance(raw, str):
                        raw = raw.encode()
                    if b"\x00" in raw:
                        meta, data = raw.split(b"\x00", 1)
                        origin = json.loads(meta.decode()).get("origin", "")
                        exclude = origin if origin and origin != "server" else None
                        if data[:1] == _CONTROL_PREFIX:
                            await self.broadcast_text_local(
                                slug, data[1:].decode(), exclude=exclude
                            )
                        else:
                            await self.broadcast_local(slug, data, exclude=exclude)

            self._redis_task = asyncio.create_task(listen())
        except Exception:
            pass


manager = ConnectionManager()


async def _persist_yjs_updates(slug: str, updates: list[bytes]) -> bool:
    """Write Yjs updates to Postgres in one transaction. True only once committed."""
    try:
        async with async_session_factory() as db:
            note_service = NoteService(db)
            note = await note_service.get_by_slug(slug, for_update=True)
            if not note:
                return False
            collab = CollaborationService(db)
            for update in updates:
                await collab.apply_update(note, update)
            await db.commit()
        return True
    except Exception:
        logger.exception("yjs_persist_failed", slug=slug)
        return False


MAX_PERSIST_BATCH = 50


async def _persist_worker(
    websocket: WebSocket, slug: str, queue: "asyncio.Queue[bytes | None]"
) -> None:
    """Persist one connection's updates in order and ack each one after it is committed.

    While a write is in flight, further updates pile up in the queue; the next write takes
    all of them (up to MAX_PERSIST_BATCH) in a single transaction, so a burst of typing
    costs one database round trip instead of one per keystroke. Each update is still acked
    individually, in order, and only after the commit that contains it.

    Relay to other editors does not wait on this (so typing stays fast); only the
    sender's "saved" indicator does. On a failed write the connection is closed so the
    client reconnects and resends everything it has not seen acknowledged.
    """
    can_reply = True
    finished = False
    while not finished:
        first = await queue.get()
        if first is None:
            return
        batch = [first]
        while len(batch) < MAX_PERSIST_BATCH and not queue.empty():
            nxt = queue.get_nowait()
            if nxt is None:
                finished = True  # persist what we have, then stop
                break
            batch.append(nxt)
        ok = await _persist_yjs_updates(slug, batch)
        if not can_reply:
            continue
        try:
            if ok:
                for _ in batch:
                    await websocket.send_json({"type": MessageType.ACK})
            else:
                await websocket.send_json({"type": MessageType.ERROR, "message": "Save failed"})
                await websocket.close(code=1011)
                can_reply = False
        except Exception:
            can_reply = False


async def authenticate_ws(
    slug: str,
    auth_data: dict[str, Any],
) -> tuple[Any, AccessContext, NoteService, CollaborationService]:
    async with async_session_factory() as db:
        note_service = NoteService(db)
        access_service = AccessService(db)
        note = await note_service.get_by_slug(slug)
        if not note or note.deleted_at:
            raise NoteNotFoundError()

        try:
            note_service._check_available(note)
        except NoteUnavailableError:
            raise

        access_token = auth_data.get("accessToken")
        readonly_token = auth_data.get("readonlyToken")
        payload = decode_access_token(access_token) if access_token else None

        try:
            access = access_service.resolve_access(
                note,
                access_token_payload=payload,
                readonly_token=readonly_token,
            )
        except NoteUnavailableError:
            raise NoteUnavailableError("Authentication required") from None
        access.session_id = auth_data.get("sessionId")

        collab = CollaborationService(db)
        await db.commit()
        return note, access, note_service, collab


_persist_tasks: set[asyncio.Task] = set()


async def handle_websocket(
    websocket: WebSocket,
    slug: str | None = None,
    view_token: str | None = None,
) -> None:
    """Serve one editor connection.

    Editors connect by slug. Read-only viewers connect by `view_token` and never learn
    the slug, which is the note's edit key.
    """
    connection_id = ""
    persist_queue: asyncio.Queue[bytes | None] | None = None
    try:
        await websocket.accept()
        raw = await websocket.receive_text()
        auth_data = parse_auth_message(raw)
        connection_id = auth_data.get("connectionId") or auth_data.get("sessionId", "unknown")

        async with async_session_factory() as db:
            note_service = NoteService(db)
            access_service = AccessService(db)
            if view_token:
                note = await note_service.get_by_readonly_token(view_token)
            else:
                note = await note_service.get_by_slug(slug or "")
            if not note or note.deleted_at:
                await websocket.send_json({"type": MessageType.ERROR, "message": "Note not available"})
                await websocket.close()
                return
            slug = note.slug  # server-side key for broadcasting; never sent to viewers

            try:
                note_service._check_available(note)
            except NoteUnavailableError:
                await websocket.send_json({"type": MessageType.ERROR, "message": "Note not available"})
                await websocket.close()
                return

            payload = (
                decode_access_token(auth_data.get("accessToken"))
                if auth_data.get("accessToken")
                else None
            )
            if view_token:
                # Possessing the unguessable token is the capability; it only ever reads.
                access = AccessContext(permission="read_only")
            else:
                try:
                    access = access_service.resolve_access(
                        note,
                        access_token_payload=payload,
                        readonly_token=auth_data.get("readonlyToken"),
                    )
                except NoteUnavailableError:
                    await websocket.send_json(
                        {"type": MessageType.ERROR, "message": "Authentication required"}
                    )
                    await websocket.close()
                    return
            access.session_id = auth_data.get("sessionId")

            collab = CollaborationService(db)
            snapshot, pending = await collab.get_document_parts(note)
            if snapshot:
                await websocket.send_bytes(b"\x01" + snapshot)
            for update in pending:
                await websocket.send_bytes(b"\x02" + update)
            await websocket.send_json({
                "type": MessageType.AUTH_OK,
                "permission": access.permission,
                "readOnly": note.is_read_only or access.is_read_only_context,
            })
            await db.commit()

        can_write = not (
            note.is_read_only or access.is_read_only_context or not access.can_write
        )

        if slug not in manager.local_connections:
            manager.local_connections[slug] = {}
        manager.local_connections[slug][connection_id] = websocket

        persist_queue = asyncio.Queue()
        persist_task = asyncio.create_task(_persist_worker(websocket, slug, persist_queue))
        _persist_tasks.add(persist_task)
        persist_task.add_done_callback(_persist_tasks.discard)

        while True:
            message = await websocket.receive()
            if message["type"] == "websocket.disconnect":
                break

            if "bytes" in message and message["bytes"]:
                data = message["bytes"]
                if data[0:1] == b"\x02":
                    update = data[1:]
                    if not can_write:
                        await websocket.send_json(
                            {"type": MessageType.ERROR, "message": "Read only"}
                        )
                        continue

                    relay = b"\x02" + update
                    await manager.broadcast_local(slug, relay, exclude=connection_id)
                    meta = json.dumps({"origin": connection_id}).encode()
                    await manager.publish_redis(slug, meta + b"\x00" + relay)
                    persist_queue.put_nowait(update)

            elif "text" in message and message["text"]:
                text_data = json.loads(message["text"])
                if text_data.get("type") == MessageType.AWARENESS and not view_token:
                    relay = json.dumps(text_data).encode()
                    await manager.broadcast_local(slug, b"\x03" + relay, exclude=connection_id)
                    meta = json.dumps({"origin": connection_id}).encode()
                    await manager.publish_redis(slug, meta + b"\x00" + b"\x03" + relay)

    except WebSocketDisconnect:
        pass
    finally:
        if persist_queue is not None:
            # Let the worker finish writing anything already received, then stop.
            persist_queue.put_nowait(None)
        if connection_id:
            manager.disconnect(slug, connection_id)
