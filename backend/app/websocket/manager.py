import asyncio
import json
from typing import Any

import redis.asyncio as aioredis
from fastapi import WebSocket, WebSocketDisconnect

from app.core.config import settings
from app.core.rate_limit import get_redis
from app.core.security import decode_access_token, hash_token
from app.db.session import async_session_factory
from app.services.access_service import AccessContext, AccessService
from app.services.collaboration_service import CollaborationService
from app.services.note_service import NoteNotFoundError, NoteService, NoteUnavailableError
from app.websocket.protocol import MessageType, parse_auth_message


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
                        await self.broadcast_local(slug, data, exclude=origin)

            self._redis_task = asyncio.create_task(listen())
        except Exception:
            pass


manager = ConnectionManager()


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

        management_token = auth_data.get("managementToken")
        access_token = auth_data.get("accessToken")
        readonly_token = auth_data.get("readonlyToken")
        payload = decode_access_token(access_token) if access_token else None

        access = access_service.resolve_access(
            note,
            management_token=management_token,
            access_token_payload=payload,
            readonly_token=readonly_token,
        )
        access.session_id = auth_data.get("sessionId")

        if note.is_password_protected and not access.can_manage and not payload and not readonly_token:
            raise NoteUnavailableError("Authentication required")

        collab = CollaborationService(db)
        await db.commit()
        return note, access, note_service, collab


async def handle_websocket(websocket: WebSocket, slug: str) -> None:
    session_id = ""
    try:
        await websocket.accept()
        raw = await websocket.receive_text()
        auth_data = parse_auth_message(raw)
        session_id = auth_data.get("sessionId", "unknown")

        async with async_session_factory() as db:
            note_service = NoteService(db)
            access_service = AccessService(db)
            note = await note_service.get_by_slug(slug)
            if not note or note.deleted_at:
                await websocket.send_json({"type": MessageType.ERROR, "message": "Note not available"})
                await websocket.close()
                return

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
            access = access_service.resolve_access(
                note,
                management_token=auth_data.get("managementToken"),
                access_token_payload=payload,
                readonly_token=auth_data.get("readonlyToken"),
            )
            access.session_id = session_id

            if note.is_password_protected and not access.can_manage and not payload and not auth_data.get("readonlyToken"):
                await websocket.send_json({"type": MessageType.ERROR, "message": "Authentication required"})
                await websocket.close()
                return

            collab = CollaborationService(db)
            state = await collab.get_document_state(note)
            if state:
                if b"||" in state:
                    snapshot, _rest = state.split(b"||", 1)
                    if snapshot:
                        await websocket.send_bytes(b"\x01" + snapshot)
                else:
                    await websocket.send_bytes(b"\x01" + state)
            await websocket.send_json({
                "type": MessageType.AUTH_OK,
                "permission": access.permission,
                "readOnly": note.is_read_only or access.is_read_only_context,
            })
            await db.commit()

        if slug not in manager.local_connections:
            manager.local_connections[slug] = {}
        manager.local_connections[slug][session_id] = websocket

        while True:
            message = await websocket.receive()
            if message["type"] == "websocket.disconnect":
                break

            if "bytes" in message and message["bytes"]:
                data = message["bytes"]
                if data[0:1] == b"\x02":
                    update = data[1:]
                    async with async_session_factory() as db:
                        note_service = NoteService(db)
                        note = await note_service.get_by_slug(slug)
                        if not note:
                            break
                        payload = decode_access_token(auth_data.get("accessToken")) if auth_data.get("accessToken") else None
                        access = AccessService(db).resolve_access(
                            note,
                            management_token=auth_data.get("managementToken"),
                            access_token_payload=payload,
                            readonly_token=auth_data.get("readonlyToken"),
                        )
                        if note.is_read_only or access.is_read_only_context or not access.can_write:
                            await websocket.send_json({"type": MessageType.ERROR, "message": "Read only"})
                            continue
                        collab = CollaborationService(db)
                        await collab.apply_update(note, update)
                        await db.commit()

                    relay = b"\x02" + update
                    await manager.broadcast_local(slug, relay, exclude=session_id)
                    meta = json.dumps({"origin": session_id}).encode()
                    await manager.publish_redis(slug, meta + b"\x00" + relay)

            elif "text" in message and message["text"]:
                text_data = json.loads(message["text"])
                if text_data.get("type") == MessageType.AWARENESS:
                    relay = json.dumps(text_data).encode()
                    await manager.broadcast_local(slug, b"\x03" + relay, exclude=session_id)
                    meta = json.dumps({"origin": session_id}).encode()
                    await manager.publish_redis(slug, meta + b"\x00" + b"\x03" + relay)

    except WebSocketDisconnect:
        pass
    finally:
        if session_id:
            manager.disconnect(slug, session_id)
