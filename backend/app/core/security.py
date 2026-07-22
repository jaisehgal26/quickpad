import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings

pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def hash_token(token: str) -> str:
    payload = f"{token}{settings.jwt_secret}".encode()
    return hashlib.sha256(payload).hexdigest()


def generate_readonly_token() -> str:
    return secrets.token_urlsafe(24)


def create_access_token(note_id: str, permission: str = "read_write") -> tuple[str, datetime]:
    expire = datetime.now(UTC) + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {
        "sub": note_id,
        "permission": permission,
        "exp": expire,
        "type": "note_access",
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=ALGORITHM), expire


def decode_access_token(token: str) -> dict[str, Any] | None:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[ALGORITHM])
        if payload.get("type") != "note_access":
            return None
        return payload
    except JWTError:
        return None
