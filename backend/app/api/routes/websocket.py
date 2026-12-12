from fastapi import APIRouter, WebSocket

from app.websocket.manager import handle_websocket

router = APIRouter()


@router.websocket("/ws/notes/{slug}")
async def websocket_endpoint(websocket: WebSocket, slug: str) -> None:
    await handle_websocket(websocket, slug=slug)


@router.websocket("/ws/view/{token}")
async def readonly_websocket_endpoint(websocket: WebSocket, token: str) -> None:
    await handle_websocket(websocket, view_token=token)
