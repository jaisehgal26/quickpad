import json
from enum import StrEnum
from typing import Any


class MessageType(StrEnum):
    AUTH = "auth"
    AUTH_OK = "auth_ok"
    ERROR = "error"
    AWARENESS = "awareness"
    SYNC = "sync"
    UPDATE = "update"
    NOTE_DELETED = "note_deleted"
    ACK = "ack"


def parse_auth_message(raw: str) -> dict[str, Any]:
    data = json.loads(raw)
    if data.get("type") != MessageType.AUTH:
        raise ValueError("Expected auth message")
    return data
