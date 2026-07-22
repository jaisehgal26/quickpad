import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings
from app.core.security import hash_token
from app.db.models import Base
from app.main import app
from app.db.session import get_db

TEST_DATABASE_URL = settings.database_url.replace("/quickpad", "/quickpad_test")


@pytest_asyncio.fixture
async def db_engine():
    engine = create_async_engine(TEST_DATABASE_URL, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest_asyncio.fixture
async def db_session(db_engine):
    factory = async_sessionmaker(db_engine, class_=AsyncSession, expire_on_commit=False)
    async with factory() as session:
        yield session


@pytest_asyncio.fixture
async def client(db_engine):
    factory = async_sessionmaker(db_engine, class_=AsyncSession, expire_on_commit=False)

    async def override_get_db():
        async with factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_health(client):
    res = await client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_create_random_note(client):
    res = await client.post("/api/notes", json={})
    assert res.status_code == 201
    data = res.json()
    assert data["note"]["slug"]
    assert data["management_token"]


@pytest.mark.asyncio
async def test_create_custom_slug(client):
    res = await client.post("/api/notes", json={"custom_slug": "my-test-note"})
    assert res.status_code == 201
    assert res.json()["note"]["slug"] == "my-test-note"


@pytest.mark.asyncio
async def test_duplicate_slug_conflict(client):
    await client.post("/api/notes", json={"custom_slug": "duplicate-slug"})
    res = await client.post("/api/notes", json={"custom_slug": "duplicate-slug"})
    assert res.status_code == 409


@pytest.mark.asyncio
async def test_invalid_slug(client):
    res = await client.post("/api/notes", json={"custom_slug": "ab"})
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_slug_availability(client):
    await client.post("/api/notes", json={"custom_slug": "taken-slug"})
    res = await client.get("/api/notes/taken-slug/availability")
    assert res.status_code == 200
    data = res.json()
    assert data["available"] is False
    assert data["reason"] == "taken"


@pytest.mark.asyncio
async def test_reserved_slug_availability(client):
    res = await client.get("/api/notes/about/availability")
    assert res.status_code == 200
    data = res.json()
    assert data["available"] is False
    assert data["reason"] == "reserved"
    assert "reserved" in data["message"].lower()


@pytest.mark.asyncio
async def test_reserved_slug_create(client):
    res = await client.post("/api/notes", json={"custom_slug": "privacy"})
    assert res.status_code == 422
    assert "reserved" in res.json()["detail"].lower()


@pytest.mark.asyncio
async def test_password_protection(client):
    create = await client.post("/api/notes", json={"custom_slug": "pwd-note"})
    token = create.json()["management_token"]
    res = await client.put(
        "/api/notes/pwd-note/password",
        json={"password": "secret123"},
        headers={"X-Management-Token": token},
    )
    assert res.status_code == 204

    locked = await client.get("/api/notes/pwd-note")
    assert locked.status_code == 401

    unlock = await client.post("/api/notes/pwd-note/unlock", json={"password": "secret123"})
    assert unlock.status_code == 200
    assert unlock.json()["access_token"]


@pytest.mark.asyncio
async def test_read_only_mode(client):
    create = await client.post("/api/notes", json={"custom_slug": "ro-note"})
    token = create.json()["management_token"]
    await client.put(
        "/api/notes/ro-note/permissions",
        json={"is_read_only": True},
        headers={"X-Management-Token": token},
    )
    get = await client.get("/api/notes/ro-note")
    assert get.json()["is_read_only"] is True


@pytest.mark.asyncio
async def test_delete_note(client):
    create = await client.post("/api/notes", json={"custom_slug": "del-note"})
    token = create.json()["management_token"]
    res = await client.delete("/api/notes/del-note", headers={"X-Management-Token": token})
    assert res.status_code == 204
    get = await client.get("/api/notes/del-note")
    assert get.status_code == 404
