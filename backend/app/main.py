from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import notes, websocket
from app.core.config import settings
from app.core.rate_limit import close_redis
from app.websocket.manager import manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    await manager.start_redis_listener()
    yield
    await close_redis()


app = FastAPI(title=settings.app_name, lifespan=lifespan)

cors_kwargs: dict = {
    "allow_credentials": True,
    "allow_methods": ["*"],
    "allow_headers": ["*"],
}

if settings.is_production:
    # Allow Vercel production + preview deployments
    cors_kwargs["allow_origins"] = settings.cors_origin_list
    cors_kwargs["allow_origin_regex"] = r"https://.*\.vercel\.app"
else:
    cors_kwargs["allow_origins"] = settings.cors_origin_list
    # Next.js may use 3001+ when 3000 is already taken
    cors_kwargs["allow_origin_regex"] = r"http://localhost:\d+"

app.add_middleware(CORSMiddleware, **cors_kwargs)

app.include_router(notes.router)
app.include_router(websocket.router)


@app.get("/api/health")
async def health():
    return {"status": "ok", "app": settings.app_name}
