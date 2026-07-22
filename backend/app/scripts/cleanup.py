import asyncio

from app.db.session import async_session_factory
from app.services.cleanup_service import CleanupService


async def run_cleanup() -> None:
    async with async_session_factory() as db:
        service = CleanupService(db)
        expired = await service.cleanup_expired_notes()
        burned = await service.cleanup_burned_notes()
        sessions = await service.cleanup_stale_sessions()
        await db.commit()
        print(f"Cleanup: expired={expired}, burned={burned}, sessions={sessions}")


if __name__ == "__main__":
    asyncio.run(run_cleanup())
