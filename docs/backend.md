# QuickPad Backend

FastAPI REST + WebSocket API for note management and real-time collaboration.

**Path:** `backend/`

---

## Directory structure

```
backend/
├── alembic/
│   ├── env.py                 # Async migration runner
│   └── versions/              # Migration files (001 → 003)
├── app/
│   ├── main.py                # FastAPI app, CORS, lifespan, routers
│   ├── api/
│   │   ├── dependencies.py    # DI: DB session, auth, rate limits
│   │   └── routes/
│   │       ├── notes.py       # REST endpoints
│   │       └── websocket.py   # WebSocket endpoint
│   ├── core/
│   │   ├── config.py          # Pydantic Settings (env vars)
│   │   ├── logging.py         # structlog JSON logger
│   │   ├── rate_limit.py      # Redis sliding-window rate limiter
│   │   └── security.py        # JWT, password hashing, token hashing
│   ├── db/
│   │   ├── models/note.py     # SQLAlchemy models
│   │   └── session.py         # Async engine + session factory
│   ├── schemas/note.py        # Pydantic request/response models
│   ├── scripts/cleanup.py     # Cleanup worker CLI
│   ├── services/              # Business logic
│   ├── utils/                 # Slug validation, URL helpers
│   └── websocket/             # WS manager, protocol, Redis relay
├── scripts/
│   ├── docker-dev.sh          # Docker: migrate + uvicorn
│   └── start.sh               # Production: migrate + uvicorn
├── tests/test_notes.py        # Integration tests
├── requirements.txt
├── Dockerfile
└── .env.example
```

---

## Running locally

### Docker (recommended)

```bash
docker compose up --build
# API at http://localhost:8000
```

### Manual

```bash
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1   # Windows
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

### Tests

```bash
cd backend && pytest
```

---

## Configuration

All settings via environment variables. Loaded by `app/core/config.py` using pydantic-settings.

See [services.md](./services.md) for the full env var table.

Key behaviors:
- `DATABASE_URL` auto-converts `postgres://` → `postgresql+asyncpg://`
- Strips `sslmode`, `ssl`, `channel_binding` from URL (handled in connect args)
- `is_production` enables `*.vercel.app` CORS regex
- Neon/production URLs auto-enable SSL in asyncpg

---

## Services

### NoteService (`app/services/note_service.py`)

Core note lifecycle.

| Method | Description |
|--------|-------------|
| `get_by_slug(slug)` | Fetch non-deleted note |
| `create_note(custom_slug, title)` | Create with random or custom slug |
| `check_slug_availability(slug)` | Returns `(available, reason, message)` |
| `get_note_for_access(slug)` | Fetch + availability check + update `last_accessed_at` |
| `update_title(note, title)` | Update title (truncated to max length) |
| `set_password(note, password)` | Argon2 hash, set `is_password_protected=True` |
| `remove_password(note)` | Clear hash and flag |
| `verify_note_password(note, password)` | Argon2 verify |
| `set_read_only(note, is_read_only)` | Toggle global read-only |
| `set_expiration(note, expires_at)` | Set expiration datetime |
| `generate_readonly_link(note)` | Generate token, store hash, return `(token, path)` |
| `delete_note(note)` | Soft delete via `deleted_at` |
| `content_from_snapshot(note)` | Decode `content_snapshot` as UTF-8 |

**Exceptions:** `NoteNotFoundError`, `NoteUnavailableError`, `SlugConflictError`, `SlugValidationError`

### AccessService (`app/services/access_service.py`)

Resolves permission context for HTTP and WebSocket.

Returns `AccessContext`:
- `permission`: `"read_write"` or `"read_only"`
- `can_write`: `permission == "read_write"`
- `is_read_only_context`: `permission == "read_only"`

**Logic:**
1. Password-protected + no JWT → `NoteUnavailableError`
2. Password-protected + valid JWT → `read_write`
3. Valid `readonly_token` matching hash → `read_only`
4. Default → `read_write`

### CollaborationService (`app/services/collaboration_service.py`)

Yjs document persistence.

| Method | Description |
|--------|-------------|
| `get_document_state(note)` | Returns snapshot + pending updates for WS sync |
| `apply_update(note, update_data)` | Validates size, inserts update, auto-compacts if threshold reached |
| `compact_from_updates(note)` | Merges updates into `content_snapshot`, deletes pending rows |
| `set_snapshot(note, snapshot)` | Direct snapshot write |

### CleanupService (`app/services/cleanup_service.py`)

| Method | Description |
|--------|-------------|
| `cleanup_expired_notes()` | Soft-delete notes where `expires_at <= now()` |
| `cleanup_stale_sessions()` | Hard-delete expired `note_access_sessions` rows |

Run via: `python -m app.scripts.cleanup`

---

## Slug rules (`app/utils/slug.py`)

| Rule | Value |
|------|-------|
| Random format | `{adjective}-{noun}-{4-char-hex}` (e.g. `calm-river-a3f2`) |
| Custom length | 3–50 characters |
| Allowed chars | Lowercase letters, numbers, hyphens |
| Forbidden | Leading/trailing hyphens, double hyphens |
| Reserved slugs | `admin`, `api`, `favicon.ico`, `health`, `login`, `n`, `new`, `settings`, `static`, `ws` |

---

## Security

### JWT (password unlock)

- Algorithm: HS256 (python-jose)
- Payload: `{ sub: note_id, permission: "read_write", exp, type: "note_access" }`
- Lifetime: `ACCESS_TOKEN_EXPIRE_MINUTES` (default 60)
- Transport: `Authorization: Bearer <token>` (HTTP) or `accessToken` (WebSocket)

### Password hashing

- Argon2 via passlib
- Rate limited: 5 attempts per slug per 15 minutes

### Token hashing

```python
SHA256(f"{token}{jwt_secret}").hexdigest()  # 64-char hex
```

Used for readonly share tokens stored in `readonly_token_hash`.

### Rate limiting (`app/core/rate_limit.py`)

Redis sorted-set sliding window. Falls back to in-memory if Redis unavailable.

| Key | Limit | Window | Endpoint |
|-----|-------|--------|----------|
| `rl:create:{key}` | 20 | 60s | `POST /api/notes` |
| `rl:slug:{slug}` | 30 | 60s | `GET /api/notes/{slug}/availability` |
| `rl:pwd:{slug}` | 5 | 900s | `POST /api/notes/{slug}/unlock` |

---

## WebSocket (`app/websocket/`)

**Endpoint:** `WS /ws/notes/{slug}`

### Connection flow

1. Client connects
2. Client sends JSON auth: `{ type: "auth", sessionId, accessToken?, readonlyToken? }`
3. Server validates note + access
4. Server sends binary Yjs snapshot (`\x01` prefix) + pending updates (`\x02` prefix)
5. Server sends JSON `{ type: "auth_ok", permission, readOnly }`
6. Message loop: binary updates, awareness JSON

### Binary prefixes

| Prefix | Meaning |
|--------|---------|
| `\x01` | Snapshot / initial sync |
| `\x02` | Yjs document update |
| `\x03` | Awareness update (cursor/presence) |

### Multi-instance relay

- Redis channel: `note:{slug}`
- Publish format: `json({"origin": sessionId})\x00<bytes>`
- Listener started in FastAPI lifespan
- Failures silently swallowed (single-instance still works)

### Persistence

Yjs updates persisted in background asyncio task — relay is not blocked on Postgres commit.

See [api.md](./api.md) for full protocol reference.

---

## API routes

See [api.md](./api.md) for the complete REST and WebSocket reference.

Quick summary:

| Method | Path | Auth |
|--------|------|------|
| GET | `/api/health` | None |
| POST | `/api/notes` | Rate limit |
| GET | `/api/notes/{slug}/availability` | Rate limit |
| GET | `/api/notes/{slug}` | Optional JWT / readonly token |
| PATCH | `/api/notes/{slug}` | Write access |
| DELETE | `/api/notes/{slug}` | Write access |
| POST | `/api/notes/{slug}/unlock` | Rate limit |
| PUT | `/api/notes/{slug}/password` | Write access |
| DELETE | `/api/notes/{slug}/password` | Password verify |
| PUT | `/api/notes/{slug}/permissions` | Write access |
| PUT | `/api/notes/{slug}/expiration` | Write access |
| POST | `/api/notes/{slug}/readonly-link` | Write access |
| WS | `/ws/notes/{slug}` | Auth message |

---

## Deployment

Production runs on Render via `scripts/start.sh`:

```bash
alembic upgrade head
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
```

See [deployment.md](./deployment.md) and [services.md](./services.md).

---

## Related docs

- [database.md](./database.md) — schema and migrations
- [api.md](./api.md) — REST and WebSocket reference
- [architecture.md](./architecture.md) — system overview
- [services.md](./services.md) — Postgres, Redis, hosting
