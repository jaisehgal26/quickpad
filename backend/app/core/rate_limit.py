import secrets
import time
from collections import defaultdict

import redis.asyncio as aioredis

from app.core.config import settings

_redis: aioredis.Redis | None = None


async def get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        _redis = aioredis.from_url(settings.redis_url, decode_responses=True)
    return _redis


async def close_redis() -> None:
    global _redis
    if _redis is not None:
        await _redis.aclose()
        _redis = None


class RateLimiter:
    """Redis-backed sliding window rate limiter."""

    def __init__(self, redis_client: aioredis.Redis) -> None:
        self.redis = redis_client

    async def is_allowed(self, key: str, limit: int, window_seconds: int) -> bool:
        now = time.time()
        pipe = self.redis.pipeline()
        pipe.zremrangebyscore(key, 0, now - window_seconds)
        # Unique member per request: using the timestamp alone made requests in the same
        # second overwrite each other, so bursts were under-counted.
        pipe.zadd(key, {f"{now}:{secrets.token_hex(4)}": now})
        pipe.zcard(key)
        pipe.expire(key, window_seconds)
        results = await pipe.execute()
        count = results[2]
        return count <= limit


# In-memory fallback for tests
_memory_counts: dict[str, list[float]] = defaultdict(list)


async def check_rate_limit(key: str, limit: int, window_seconds: int) -> bool:
    try:
        redis = await get_redis()
        limiter = RateLimiter(redis)
        return await limiter.is_allowed(key, limit, window_seconds)
    except Exception:
        now = time.time()
        window_start = now - window_seconds
        _memory_counts[key] = [t for t in _memory_counts[key] if t > window_start]
        if len(_memory_counts[key]) >= limit:
            return False
        _memory_counts[key].append(now)
        return True
