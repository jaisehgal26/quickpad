import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings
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
    assert data["url"]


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
    res = await client.get("/api/notes/api/availability")
    assert res.status_code == 200
    data = res.json()
    assert data["available"] is False
    assert data["reason"] == "reserved"
    assert "reserved" in data["message"].lower()


@pytest.mark.asyncio
async def test_reserved_slug_create(client):
    res = await client.post("/api/notes", json={"custom_slug": "admin"})
    assert res.status_code == 422
    assert "reserved" in res.json()["detail"].lower()


@pytest.mark.asyncio
async def test_password_protection(client):
    await client.post("/api/notes", json={"custom_slug": "pwd-note"})
    res = await client.put(
        "/api/notes/pwd-note/password",
        json={"password": "secret123"},
    )
    assert res.status_code == 204

    locked = await client.get("/api/notes/pwd-note")
    assert locked.status_code == 401

    unlock = await client.post("/api/notes/pwd-note/unlock", json={"password": "secret123"})
    assert unlock.status_code == 200
    unlock_data = unlock.json()
    assert unlock_data["access_token"]
    assert unlock_data["expires_at"]

    unlocked = await client.get(
        "/api/notes/pwd-note",
        headers={"Authorization": f"Bearer {unlock_data['access_token']}"},
    )
    assert unlocked.status_code == 200

    remove = await client.request(
        "DELETE",
        "/api/notes/pwd-note/password",
        json={"password": "wrong"},
    )
    assert remove.status_code == 401

    remove_ok = await client.request(
        "DELETE",
        "/api/notes/pwd-note/password",
        json={"password": "secret123"},
    )
    assert remove_ok.status_code == 204


@pytest.mark.asyncio
async def test_read_only_mode(client):
    await client.post("/api/notes", json={"custom_slug": "ro-note"})
    await client.put(
        "/api/notes/ro-note/permissions",
        json={"is_read_only": True},
    )
    get = await client.get("/api/notes/ro-note")
    assert get.json()["is_read_only"] is True


@pytest.mark.asyncio
async def test_delete_note(client):
    await client.post("/api/notes", json={"custom_slug": "del-note"})
    res = await client.delete("/api/notes/del-note")
    assert res.status_code == 204
    get = await client.get("/api/notes/del-note")
    assert get.status_code == 404


async def _protect(client, slug: str, password: str) -> None:
    await client.post("/api/notes", json={"custom_slug": slug})
    res = await client.put(f"/api/notes/{slug}/password", json={"password": password})
    assert res.status_code == 204


@pytest.mark.asyncio
async def test_address_of_a_deleted_note_can_be_used_again(client):
    old_ids = []
    for _ in range(3):
        res = await client.get("/api/notes/used-again/availability")
        assert res.json()["available"] is True
        res = await client.post("/api/notes", json={"custom_slug": "used-again"})
        assert res.status_code == 201
        assert res.json()["note"]["id"] not in old_ids
        old_ids.append(res.json()["note"]["id"])
        # The old read-only link must not open the new note.
        res = await client.post("/api/notes/used-again/readonly-link")
        old_token = res.json()["token"]
        assert (await client.delete("/api/notes/used-again")).status_code == 204

    res = await client.post("/api/notes", json={"custom_slug": "used-again"})
    assert res.status_code == 201
    assert (await client.get(f"/api/view/{old_token}")).status_code == 404


@pytest.mark.asyncio
async def test_unlock_token_is_bound_to_its_note(client):
    await _protect(client, "note-a", "password-a")
    await _protect(client, "note-b", "password-b")

    unlock = await client.post("/api/notes/note-a/unlock", json={"password": "password-a"})
    token = unlock.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    own = await client.get("/api/notes/note-a", headers=headers)
    assert own.status_code == 200

    other = await client.get("/api/notes/note-b", headers=headers)
    assert other.status_code == 401


@pytest.mark.asyncio
async def test_readonly_token_never_grants_write(client):
    await client.post("/api/notes", json={"custom_slug": "share-me"})
    link = await client.post("/api/notes/share-me/readonly-link")
    assert link.status_code == 200
    good_token = link.json()["token"]

    for token in (good_token, "not-the-real-token"):
        res = await client.patch(
            "/api/notes/share-me",
            params={"readonly_token": token},
            json={"title": "hijacked"},
        )
        assert res.status_code == 403


@pytest.mark.asyncio
async def test_pending_updates_are_returned_separately_and_never_compacted(db_session):
    from app.services.collaboration_service import CollaborationService
    from app.services.note_service import NoteService

    note = await NoteService(db_session).create_note(custom_slug="parts-note")
    collab = CollaborationService(db_session)
    # More updates than the compaction threshold: nothing may be merged or dropped.
    updates = [bytes([i % 250 + 1, 2, 3]) for i in range(settings.yjs_compaction_threshold + 5)]
    for u in updates:
        await collab.apply_update(note, u)
    await db_session.commit()

    snapshot, pending = await collab.get_document_parts(note)
    assert snapshot is None
    assert pending == updates


@pytest.mark.asyncio
async def test_readonly_link_hides_slug_and_resolves_by_token(client):
    await client.post("/api/notes", json={"custom_slug": "secret-slug"})
    link = (await client.post("/api/notes/secret-slug/readonly-link")).json()
    assert "secret-slug" not in link["url"]
    assert link["url"].endswith("/r/" + link["token"])

    view = await client.get("/api/view/" + link["token"])
    assert view.status_code == 200
    assert "secret-slug" not in view.text
    assert set(view.json()) == {"title", "expires_at", "updated_at"}

    assert (await client.get("/api/view/not-a-token")).status_code == 404


@pytest.mark.asyncio
async def test_regenerating_readonly_link_revokes_the_old_one(client):
    await client.post("/api/notes", json={"custom_slug": "rotate-me"})
    old = (await client.post("/api/notes/rotate-me/readonly-link")).json()["token"]
    new = (await client.post("/api/notes/rotate-me/readonly-link")).json()["token"]
    assert (await client.get("/api/view/" + old)).status_code == 404
    assert (await client.get("/api/view/" + new)).status_code == 200


@pytest.mark.asyncio
async def test_rest_note_does_not_claim_to_carry_document_text(client):
    await client.post("/api/notes", json={"custom_slug": "no-rest-content"})
    res = await client.get("/api/notes/no-rest-content")
    assert res.json()["content"] is None
