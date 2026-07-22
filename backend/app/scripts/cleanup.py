import asyncio

from app.db.session import async_session_factory
from app.services.cleanup_service import CleanupService


async def run_cleanup() -> None:
    async with async_session_factory() as db:
        service = CleanupService(db)
        expired = await service.cleanup_expired_notes()
        sessions = await service.cleanup_stale_sessions()
        await db.commit()
        print(f"Cleanup: expired={expired}, sessions={sessions}")


if __name__ == "__main__":
    asyncio.run(run_cleanup())
