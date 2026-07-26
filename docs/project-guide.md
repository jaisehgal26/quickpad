# QuickPad — Complete Project Guide

> **Write together. Share with a link.**

This document is a detailed reference for the QuickPad monorepo: what it does, how it is structured, and how every major piece (frontend, backend, PostgreSQL, Redis, WebSockets, deployment, and tooling) fits together.

For a shorter architecture overview, see [architecture.md](./architecture.md). For production deployment steps, see [deployment.md](./deployment.md).

---

## Table of contents

1. [Product overview](#1-product-overview)
2. [System architecture](#2-system-architecture)
3. [Monorepo layout](#3-monorepo-layout)
4. [Technology stack](#4-technology-stack)
5. [Backend (FastAPI)](#5-backend-fastapi)
6. [Frontend (Next.js)](#6-frontend-nextjs)
7. [PostgreSQL database](#7-postgresql-database)
8. [Redis](#8-redis)
9. [Real-time collaboration (Yjs + WebSockets)](#9-real-time-collaboration-yjs--websockets)
10. [Security and access control](#10-security-and-access-control)
11. [API reference](#11-api-reference)
12. [WebSocket protocol](#12-websocket-protocol)
13. [Local development](#13-local-development)
14. [Testing](#14-testing)
15. [Deployment](#15-deployment)
16. [Environment variables](#16-environment-variables)
17. [Operational tasks](#17-operational-tasks)
18. [SDLC and agent pipeline](#18-sdlc-and-agent-pipeline)
19. [Feature status and history](#19-feature-status-and-history)
20. [Troubleshooting](#20-troubleshooting)

---

## 1. Product overview

QuickPad is a **no-account collaborative notepad**. Users create a note instantly, get a shareable URL, and can edit together in real time.

### Core capabilities

| Capability | Description |
|------------|-------------|
| Instant creation | Random slug (`calm-river-a1b2`) or custom URL (`my-note`) |
| Real-time editing | Yjs CRDT over WebSockets; multiple users see changes live |
| Password protection | Optional Argon2-hashed password; 1-hour JWT unlock session |
| Read-only sharing | Backend-enforced read-only links via `?view=readonly&token=...` |
| Note-level read-only | Toggle to make the entire note read-only for all editors |
| Expiration | Optional `expires_at`; soft-deleted when expired |
| Offline editing | `y-indexeddb` persists local Yjs state; reconnect merges |
| No accounts | Access is URL-based (open link, password, or read-only token) |

### Production URLs

| Service | URL / platform |
|---------|----------------|
| Frontend | https://quickpad.jaisehgal.com (Vercel) |
| Backend API | Render (`quickpad-api`) |
| PostgreSQL | Neon (serverless Postgres) |
| Redis | Upstash (serverless Redis, TLS) |

---

## 2. System architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              User browser                                │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────┐  │
│  │ Next.js UI       │  │ Yjs + CodeMirror │  │ IndexedDB (offline)  │  │
│  │ (React 19)       │  │ collaboration    │  │ y-indexeddb          │  │
│  └────────┬─────────┘  └────────┬─────────┘  └──────────────────────┘  │
│           │ REST (fetch)         │ WebSocket (binary + JSON)              │
└───────────┼──────────────────────┼──────────────────────────────────────┘
            │                      │
            ▼                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     FastAPI backend (Render)                             │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────┐  ┌───────────────┐  │
│  │ REST routes │  │ WS manager   │  │ Services    │  │ Rate limiter  │  │
│  │ /api/notes  │  │ /ws/notes/*  │  │ Note/Collab │  │ (Redis ZSET)  │  │
│  └──────┬──────┘  └──────┬───────┘  └──────┬──────┘  └───────┬───────┘  │
└─────────┼────────────────┼─────────────────┼─────────────────┼──────────┘
          │                │                 │                 │
          ▼                ▼                 ▼                 ▼
   ┌────────────┐   ┌────────────┐    ┌────────────┐    ┌────────────┐
   │ PostgreSQL │   │ Redis      │    │ Alembic    │    │ structlog  │
   │ (Neon)     │   │ pub/sub +  │    │ migrations │    │ logging    │
   │            │   │ rate limit │    │            │    │            │
   └────────────┘   └────────────┘    └────────────┘    └────────────┘
```

### Request flow (REST)

```
HTTP request
  → CORS middleware
  → Route handler (app/api/routes/)
  → Dependency injection (auth, rate limit, DB session)
  → Service layer (business logic)
  → SQLAlchemy ORM (PostgreSQL)
  → Pydantic response schema
```

### Request flow (WebSocket)

```
WebSocket connect
  → First message: JSON auth payload
  → AccessService resolves permissions
  → CollaborationService loads Yjs state from DB
  → Send snapshot + pending updates to client
  → Loop: receive Yjs updates → broadcast local + Redis pub/sub → persist async
```

---

## 3. Monorepo layout

```
/
├── backend/                 # FastAPI API + WebSocket server
│   ├── app/
│   │   ├── api/             # Routes and FastAPI dependencies
│   │   ├── core/            # Config, security, rate limiting, logging
│   │   ├── db/              # SQLAlchemy models and session
│   │   ├── schemas/         # Pydantic request/response models
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Slug validation, URL helpers
│   │   ├── websocket/       # Connection manager, protocol
│   │   ├── scripts/         # Cleanup worker
│   │   └── main.py          # FastAPI app entry point
│   ├── alembic/             # Database migrations
│   ├── tests/               # pytest API tests
│   ├── scripts/             # start.sh, docker-dev.sh
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/                # Next.js App Router UI
│   ├── app/                 # Routes, layouts, metadata
│   ├── components/          # React components (editor, notes, ui)
│   ├── lib/                 # API client, collaboration, storage, SEO
│   ├── tests/               # Vitest unit tests
│   ├── playwright/          # E2E smoke tests
│   ├── Dockerfile
│   └── package.json
│
├── docs/                    # Architecture, deployment, handoffs
├── docker-compose.yml       # Local Postgres + Redis + backend
├── render.yaml              # Render Blueprint for backend
└── .cursor/                 # Agent rules and SDLC pipeline
```

### Stack boundaries

| Change type | Location |
|-------------|----------|
| API endpoints, DB models, WebSocket | `backend/` only |
| UI, client-side collaboration | `frontend/` only |
| Cross-cutting docs | `docs/` |

---

## 4. Technology stack

### Backend

| Package | Version | Purpose |
|---------|---------|---------|
| FastAPI | 0.115.x | HTTP + WebSocket framework |
| Uvicorn | 0.32.x | ASGI server |
| SQLAlchemy | 2.0.x | Async ORM |
| asyncpg | 0.30.x | PostgreSQL async driver |
| Alembic | 1.14.x | Schema migrations |
| Pydantic | 2.10.x | Validation and settings |
| python-jose | 3.3.x | JWT encode/decode |
| passlib + argon2 | 1.7.x | Password hashing |
| redis | 5.2.x | Async Redis client |
| structlog | 24.4.x | Structured logging |
| pytest + httpx | — | API testing |

### Frontend

| Package | Version | Purpose |
|---------|---------|---------|
| Next.js | 16.2.x | App Router, SSR/SSG |
| React | 19.2.x | UI |
| TypeScript | 5.x | Type safety |
| Tailwind CSS | 4.x | Styling |
| CodeMirror 6 | 6.x | Text editor |
| Yjs | 13.6.x | CRDT document model |
| y-codemirror.next | 0.3.x | CodeMirror ↔ Yjs binding |
| y-indexeddb | 9.0.x | Offline persistence |
| TanStack Query | 5.x | (available; minimal use) |
| Zustand | 5.x | (available; minimal use) |
| Vitest | 4.x | Unit tests |
| Playwright | 1.61.x | E2E tests |
| Sonner | 2.x | Toast notifications |

### Infrastructure

| Service | Local | Production |
|---------|-------|------------|
| PostgreSQL 16 | Docker Compose | Neon |
| Redis 7 | Docker Compose | Upstash (`rediss://`) |
| Backend | Docker / uvicorn | Render (free tier) |
| Frontend | `npm run dev` | Vercel |

---

## 5. Backend (FastAPI)

### Entry point

`backend/app/main.py` creates the FastAPI app with:

- **Lifespan**: starts Redis pub/sub listener on boot; closes Redis on shutdown
- **CORS**: production allows configured origins + `https://*.vercel.app` regex for previews
- **Routers**: `notes` (REST) and `websocket`
- **Health**: `GET /api/health`

### Layering

| Layer | Path | Responsibility |
|-------|------|----------------|
| Routes | `app/api/routes/` | HTTP/WS handlers, status codes |
| Dependencies | `app/api/dependencies.py` | Auth, rate limits, access resolution |
| Services | `app/services/` | Business rules |
| Models | `app/db/models/` | SQLAlchemy entities |
| Schemas | `app/schemas/` | Pydantic I/O models |
| Core | `app/core/` | Config, security, rate limiting |

### Services

#### `NoteService` (`note_service.py`)

- CRUD for notes (create, get, update title, soft delete)
- Slug validation and availability checks
- Password set/remove/verify (Argon2)
- Read-only mode toggle
- Expiration management
- Read-only link token generation
- Content extraction from `content_snapshot` (UTF-8 decode)

#### `CollaborationService` (`collaboration_service.py`)

- Loads Yjs document state: snapshot + incremental updates
- Applies incoming Yjs updates with sequence numbers
- **Compaction**: when pending updates ≥ `YJS_COMPACTION_THRESHOLD` (default 100), merges into `content_snapshot` and deletes pending rows

#### `AccessService` (`access_service.py`)

- Resolves access context from JWT and/or read-only token
- Password-protected notes require a valid JWT
- Read-only token grants `read_only` permission
- Open notes grant `read_write` to anyone with the URL

#### `CleanupService` (`cleanup_service.py`)

- Soft-deletes expired notes (`expires_at <= now`)
- Removes stale `note_access_sessions` rows

### Configuration (`app/core/config.py`)

Settings are loaded via `pydantic-settings` from `.env`:

| Setting | Default | Description |
|---------|---------|-------------|
| `APP_ENV` | `development` | `production` enables stricter CORS/SSL |
| `DATABASE_URL` | required | Auto-normalized to `postgresql+asyncpg://` |
| `REDIS_URL` | required | `redis://` or `rediss://` |
| `JWT_SECRET` | required | Signs access tokens |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed origins |
| `FRONTEND_URL` | `http://localhost:3000` | Used for share link generation |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | 60 | Password unlock session length |
| `PASSWORD_ATTEMPT_LIMIT` | 5 | Max unlock attempts per window |
| `PASSWORD_ATTEMPT_WINDOW_SECONDS` | 900 | 15-minute rate limit window |
| `MAX_NOTE_SIZE_BYTES` | 1,048,576 | 1 MB cap on Yjs updates |
| `MAX_TITLE_LENGTH` | 200 | Title character limit |
| `YJS_COMPACTION_THRESHOLD` | 100 | Updates before compaction |

**Database URL normalization**: Neon/Heroku-style `postgres://` URLs are converted to `postgresql+asyncpg://`. Query params like `sslmode` are stripped (SSL is set via `connect_args` when needed).

### Database session (`app/db/session.py`)

- Async SQLAlchemy engine with `asyncpg`
- SSL enabled when connecting to Neon or in production
- `get_db()` dependency auto-commits on success, rolls back on error

### Slug rules (`app/utils/slug.py`)

- **Random slugs**: `{adjective}-{noun}-{4-char-hex}` (e.g. `calm-river-a1b2`)
- **Custom slugs**: 3–50 chars, lowercase alphanumeric + hyphens, no leading/trailing hyphens
- **Reserved**: `admin`, `api`, `health`, `login`, `new`, `settings`, `static`, `ws`, etc.

### Startup scripts

| Script | Purpose |
|--------|---------|
| `scripts/start.sh` | Production: validate DB URL → `alembic upgrade head` → uvicorn |
| `scripts/docker-dev.sh` | Development: migrations + uvicorn with reload |

---

## 6. Frontend (Next.js)

### Routing (App Router)

| Route | File | Description |
|-------|------|-------------|
| `/` | `app/page.tsx` | Homepage with create-note form |
| `/[slug]` | `app/[slug]/page.tsx` | Note editor |
| `/n/:slug` | `next.config.ts` redirect | Permanent redirect to `/:slug` |

Read-only links use query params: `/:slug?view=readonly&token=...`

### Key pages and components

```
app/
├── layout.tsx          # Root layout, fonts, SEO JSON-LD, Providers
├── page.tsx            # Homepage
├── [slug]/
│   ├── page.tsx        # Note editor wrapper
│   ├── loading.tsx     # Loading skeleton
│   └── not-found.tsx   # 404 for invalid routes
├── globals.css         # Tailwind + custom dialog/theme styles
├── manifest.ts         # PWA manifest
├── sitemap.ts          # SEO sitemap (homepage only)
├── robots.ts           # Crawler rules
└── opengraph-image.tsx # OG image generation

components/
├── editor/
│   └── collaborative-editor.tsx   # CodeMirror 6 + Yjs binding
├── layout/
│   ├── notepad-shell.tsx          # App shell wrapper
│   └── quickpad-logo.tsx
├── notes/
│   ├── note-editor-page.tsx       # Main editor orchestration
│   ├── create-note-form.tsx       # Homepage note creation
│   ├── password-gate.tsx          # Password unlock UI
│   ├── share-dialog.tsx           # Copy/share link
│   ├── note-settings.tsx          # Password, expiration
│   ├── delete-note-dialog.tsx
│   ├── notepad-header.tsx         # Title, actions, presence
│   ├── editor-footer.tsx          # Word/char count, status
│   ├── connection-indicator.tsx
│   ├── save-status-indicator.tsx
│   └── note-unavailable-view.tsx  # 404/410 + claim slug
└── ui/                            # Button, Input, Badge (shadcn-style)
```

### Client libraries (`frontend/lib/`)

| Module | Purpose |
|--------|---------|
| `api.ts` | Typed REST client; `ApiError` for HTTP failures |
| `collaboration.ts` | `NoteCollaboration` class: WebSocket, Yjs, reconnect |
| `storage.ts` | sessionStorage JWT, localStorage session ID + display name |
| `note-path.ts` | URL helpers, reserved slugs, read-only paths |
| `validation.ts` | Client-side slug validation (mirrors backend) |
| `note-export.ts` | Copy to clipboard, export as `.txt` |
| `text-stats.ts` | Word/character counting |
| `seo.ts` | Metadata, Open Graph, JSON-LD |
| `utils.ts` | `cn()` Tailwind class merge helper |

### `NoteEditorPage` lifecycle

1. **Load note** via REST (`api.getNote`) with optional access/readonly tokens
2. Handle **401** → show password gate; **404/410** → unavailable view
3. On success, create **`NoteCollaboration`** instance and connect WebSocket
4. Render **`CollaborativeEditor`** bound to `collab.ytext`
5. Poll every 30s to re-lock if password JWT expired
6. Keyboard shortcuts: `Cmd/Ctrl+Shift+S` share, `Cmd/Ctrl+,` settings

### Browser storage

| Key | Storage | Content |
|-----|---------|---------|
| `quickpad:session` | localStorage | Persistent browser session UUID |
| `quickpad:access:{slug}` | sessionStorage | JWT + expiry for password unlock |
| `quickpad:display-name` | localStorage | Random display name for presence |
| `quickpad-{slug}` | IndexedDB (via y-indexeddb) | Yjs document offline cache |

### Styling

- **Tailwind CSS 4** with PostCSS
- **Geist** and **Geist Mono** fonts (Google Fonts via `next/font`)
- Custom CSS variables for dialogs, editor chrome
- Mobile-responsive layout (`sm:` breakpoints)

### SEO

- Homepage is indexable with rich metadata and JSON-LD (`WebSite`, `Organization`, `WebApplication`)
- Individual note pages use `noIndex: true` (private content)
- `sitemap.ts` exports only `/`
- `NEXT_PUBLIC_APP_URL` drives canonical URLs

---

## 7. PostgreSQL database

### Schema (current state after migration 003)

#### `notes`

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `slug` | VARCHAR(50) | Unique URL identifier |
| `title` | VARCHAR(200) | Note title |
| `content_snapshot` | BYTEA | Compacted Yjs state or UTF-8 text snapshot |
| `is_read_only` | BOOLEAN | Note-level read-only flag |
| `is_password_protected` | BOOLEAN | Whether password is required |
| `password_hash` | VARCHAR(255) | Argon2 hash (nullable) |
| `readonly_token_hash` | VARCHAR(64) | SHA-256 of read-only share token |
| `expires_at` | TIMESTAMPTZ | Optional expiration |
| `yjs_sequence` | BIGINT | Monotonic update counter |
| `created_at` | TIMESTAMPTZ | Creation time |
| `updated_at` | TIMESTAMPTZ | Last metadata update |
| `last_accessed_at` | TIMESTAMPTZ | Last REST access |
| `deleted_at` | TIMESTAMPTZ | Soft delete timestamp |

**Indexes**: `slug` (unique)

#### `yjs_updates`

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `note_id` | UUID | FK → `notes.id` (CASCADE) |
| `update_data` | BYTEA | Raw Yjs update binary |
| `sequence_number` | BIGINT | Ordered sequence per note |
| `created_at` | TIMESTAMPTZ | Insert time |

**Indexes**: `(note_id, sequence_number)`

#### `note_access_sessions`

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `note_id` | UUID | FK → `notes.id` (CASCADE) |
| `session_token_hash` | VARCHAR(64) | Hashed session token |
| `permission` | VARCHAR(20) | `read_write` or `read_only` |
| `expires_at` | TIMESTAMPTZ | Session expiry |
| `created_at` | TIMESTAMPTZ | Creation time |
| `last_seen_at` | TIMESTAMPTZ | Last activity (nullable) |

> **Note**: `note_access_sessions` exists in the schema but the current access flow primarily uses stateless JWTs in the client. The cleanup worker still prunes expired session rows.

### Migrations

| Revision | File | Changes |
|----------|------|---------|
| 001 | `001_initial.py` | Full initial schema (notes, versions, yjs_updates, sessions, burn_events) |
| 002 | `002_remove_versioning.py` | Dropped `note_versions` table and `version` column |
| 003 | `003_remove_burn_and_owner.py` | Removed burn-after-reading, management tokens |

Run migrations:

```bash
cd backend
alembic upgrade head
```

### Soft delete

Notes are never hard-deleted via the API. `delete_note()` sets `deleted_at`. Expired notes are also soft-deleted by the cleanup worker.

---

## 8. Redis

Redis serves two purposes in QuickPad:

### 1. WebSocket pub/sub (multi-instance sync)

When the backend runs multiple instances (or will in the future), local WebSocket connections only exist on one process. Redis broadcasts updates across instances.

```
Client A (instance 1) sends Yjs update
  → Instance 1 broadcasts to local connections
  → Instance 1 publishes to Redis channel "note:{slug}"
  → Instance 2 receives via psubscribe "note:*"
  → Instance 2 broadcasts to its local connections (excluding origin session)
```

**Implementation** (`app/websocket/manager.py`):

- **Publish**: `PUBLISH note:{slug} {metadata}\x00{payload}`
- **Subscribe**: `PSUBSCRIBE note:*` on app startup
- **Metadata**: JSON `{"origin": "session-id"}` prepended with `\x00` separator
- Origin session is excluded from local relay to prevent echo

### 2. Rate limiting

Sliding-window rate limiter using Redis sorted sets (`app/core/rate_limit.py`):

| Key pattern | Limit | Window | Endpoint |
|-------------|-------|--------|----------|
| `rl:create:*` | 20 | 60s | `POST /api/notes` |
| `rl:slug:{slug}` | 30 | 60s | `GET /api/notes/{slug}/availability` |
| `rl:pwd:{slug}` | 5 | 900s | `POST /api/notes/{slug}/unlock` |

Falls back to in-memory rate limiting if Redis is unavailable (used in tests).

### Connection

- Single shared async Redis client (`get_redis()`)
- `decode_responses=True` for rate limiter string operations
- Closed on app shutdown via `close_redis()`

### Production (Upstash)

Use the TLS URL: `rediss://default:token@xxx.upstash.io:6379`

---

## 9. Real-time collaboration (Yjs + WebSockets)

### Document model

- One **Yjs document** per note
- Single shared type: `Y.Text` named `"content"`
- CodeMirror binds to this via `y-codemirror.next`

### Persistence strategy

```
┌─────────────────────────────────────────────────────────┐
│                    PostgreSQL                            │
│  content_snapshot (BYTEA)  +  yjs_updates (incremental) │
│                                                          │
│  On load: snapshot || pending updates sent to client    │
│  On write: append to yjs_updates, increment yjs_sequence│
│  Compaction (≥100 updates): merge → snapshot, clear rows│
└─────────────────────────────────────────────────────────┘
```

### Client-side flow

1. `NoteCollaboration` creates `Y.Doc` + `IndexeddbPersistence`
2. WebSocket connects to `/ws/notes/{slug}`
3. Sends auth JSON as first message
4. Receives `auth_ok` + binary snapshot/updates
5. Local edits trigger `ydoc.on("update")` → `sendUpdate()` (RAF-batched)
6. Remote updates applied with origin `"remote"` to avoid echo
7. On disconnect: status `reconnecting`, retry every 2s
8. Offline edits persist in IndexedDB; sync on reconnect

### Server-side flow

1. Authenticate first WebSocket message
2. Load document state from DB
3. Send binary frames:
   - `\x01` + snapshot
   - `\x02` + pending updates (if snapshot exists, separated by `||` in DB layer)
4. On client update (`\x02` prefix): relay locally + Redis + async DB persist
5. Awareness messages (`\x03` prefix): relay presence (cursor/user info)

---

## 10. Security and access control

### Access modes

| Mode | How it works | Permissions |
|------|--------------|-------------|
| **Open link** | Anyone with URL | Read, write, delete, change settings |
| **Password protected** | `POST /unlock` → JWT in `Authorization: Bearer` | Read/write while JWT valid (1 hour) |
| **Read-only link** | `?view=readonly&token=...` | View only; enforced on REST and WebSocket |
| **Note read-only** | `is_read_only=true` on note | All connections read-only |

### Token types

| Token | Storage | Algorithm | Purpose |
|-------|---------|-----------|---------|
| Access JWT | sessionStorage | HS256 (jose) | Password unlock session |
| Read-only token | URL query param | SHA-256 hash in DB | Share view-only access |

JWT payload:

```json
{
  "sub": "<note-uuid>",
  "permission": "read_write",
  "exp": "<timestamp>",
  "type": "note_access"
}
```

### Password security

- **Hashing**: Argon2 via passlib
- **Rate limiting**: 5 attempts per 15 minutes per slug
- **No content leak**: `GET /api/notes/{slug}` returns 401 before any content for protected notes

### CORS

- Development: `http://localhost:3000`
- Production: configured origin(s) + regex for `https://*.vercel.app`

### Input limits

- Max note size: 1 MB (Yjs updates)
- Max title: 200 characters
- Slug validation on both client and server

---

## 11. API reference

Base path: `/api`

### Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | None | `{"status": "ok", "app": "QuickPad"}` |

### Notes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/notes` | Rate limited | Create note (random or custom slug) |
| GET | `/notes/{slug}` | Optional JWT/readonly token | Get note metadata + content |
| PATCH | `/notes/{slug}` | Write access | Update title |
| DELETE | `/notes/{slug}` | Write access | Soft delete |
| GET | `/notes/{slug}/availability` | Rate limited | Check slug availability |
| POST | `/notes/{slug}/unlock` | Rate limited | Unlock password-protected note |
| PUT | `/notes/{slug}/password` | Write access | Set password |
| DELETE | `/notes/{slug}/password` | Password verify | Remove password |
| PUT | `/notes/{slug}/permissions` | Write access | Toggle read-only |
| PUT | `/notes/{slug}/expiration` | Write access | Set expiration |
| POST | `/notes/{slug}/readonly-link` | Write access | Generate read-only share link |

### Common HTTP status codes

| Code | Meaning |
|------|---------|
| 201 | Note created |
| 204 | Success, no body (delete, password set) |
| 401 | Authentication required (password) |
| 403 | Read-only access |
| 404 | Note not found |
| 409 | Slug conflict |
| 410 | Note expired or unavailable |
| 422 | Validation error |
| 429 | Rate limited |

---

## 12. WebSocket protocol

**Endpoint**: `ws(s)://{host}/ws/notes/{slug}`

### Connection handshake

1. Client opens WebSocket
2. Client sends JSON (first message only):

```json
{
  "type": "auth",
  "sessionId": "<uuid>",
  "accessToken": "<jwt-or-null>",
  "readonlyToken": "<token-or-null>"
}
```

3. Server responds with JSON:

```json
{
  "type": "auth_ok",
  "permission": "read_write",
  "readOnly": false
}
```

4. Server may send binary frames before `auth_ok`:
   - `\x01` + snapshot bytes
   - `\x02` + update bytes

### Message types (after auth)

| Direction | Format | Description |
|-----------|--------|-------------|
| Client → Server | `\x02` + Yjs update | Document change |
| Client → Server | JSON `{"type": "awareness", "user": {...}}` | Presence |
| Server → Client | `\x01` / `\x02` + bytes | Snapshot / update |
| Server → Client | `\x03` + JSON | Awareness relay |
| Server → Client | JSON `{"type": "error", "message": "..."}` | Auth/permission errors |

### Error messages

| Message | Client behavior |
|---------|-----------------|
| `Authentication required` | Show password gate |
| `Note not available` | Show unavailable view |
| `Read only` | Ignore write attempt |

---

## 13. Local development

### Option A: Docker Compose (backend + DB + Redis)

```bash
docker compose up --build
```

| Service | URL |
|---------|-----|
| Backend | http://localhost:8000 |
| PostgreSQL | localhost:5432 (user/pass/db: `quickpad`) |
| Redis | localhost:6379 |

Frontend is commented out in `docker-compose.yml` — run it separately:

```bash
cd frontend
npm install
# Create .env.local with:
# NEXT_PUBLIC_API_URL=http://localhost:8000
# NEXT_PUBLIC_WS_URL=ws://localhost:8000
# NEXT_PUBLIC_APP_URL=http://localhost:3000
npm run dev
```

### Option B: Fully local

**Prerequisites**: Node.js 20+, Python 3.11+, PostgreSQL 16, Redis 7

```bash
# Backend
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

### Useful commands

```bash
# Backend lint
cd backend && ruff check .

# Frontend type check
cd frontend && npm run type-check

# Frontend lint
cd frontend && npm run lint
```

---

## 14. Testing

### Backend (`pytest`)

Location: `backend/tests/`

```bash
cd backend
pytest
```

Uses a separate test database (`quickpad_test`). Tests cover:

- Health endpoint
- Note creation (random + custom slug)
- Slug conflicts and validation
- Password protection flow
- Read-only permissions
- Expiration

### Frontend unit tests (`Vitest`)

Location: `frontend/tests/`

```bash
cd frontend
npm test
```

Covers: slug validation, note paths, note export utilities.

### E2E (`Playwright`)

Location: `frontend/playwright/`

```bash
cd frontend
npm run test:e2e
```

Smoke tests: homepage load, create note, mobile layout.

---

## 15. Deployment

### Architecture (production)

```
Vercel (frontend)  →  Render (backend)  →  Neon (Postgres)
                              ↓
                         Upstash (Redis)
```

### Render (backend)

- Blueprint: `render.yaml`
- Root directory: `backend`
- Start: `bash scripts/start.sh` (migrations + uvicorn)
- Health check: `/api/health`

### Vercel (frontend)

- Root directory: `frontend`
- Config: `frontend/vercel.json`
- Custom domain: `quickpad.jaisehgal.com`

### Known production caveat

Render free tier sleeps after ~15 minutes idle. First request after sleep takes 30–60 seconds (cold start). WebSocket connections may fail until the API is awake.

See [deployment.md](./deployment.md) for full step-by-step instructions.

---

## 16. Environment variables

### Backend (`backend/.env`)

| Variable | Required | Example |
|----------|----------|---------|
| `APP_ENV` | No | `development` / `production` |
| `APP_NAME` | No | `QuickPad` |
| `DATABASE_URL` | Yes | `postgresql+asyncpg://...` |
| `REDIS_URL` | Yes | `redis://localhost:6379/0` |
| `JWT_SECRET` | Yes | Random 48+ char secret |
| `CORS_ORIGINS` | No | `http://localhost:3000` |
| `FRONTEND_URL` | No | `http://localhost:3000` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | `60` |
| `PASSWORD_ATTEMPT_LIMIT` | No | `5` |
| `PASSWORD_ATTEMPT_WINDOW_SECONDS` | No | `900` |
| `MAX_NOTE_SIZE_BYTES` | No | `1048576` |
| `MAX_TITLE_LENGTH` | No | `200` |
| `YJS_COMPACTION_THRESHOLD` | No | `100` |

### Frontend (`frontend/.env.local`)

| Variable | Required | Example |
|----------|----------|---------|
| `NEXT_PUBLIC_API_URL` | Yes | `http://localhost:8000` |
| `NEXT_PUBLIC_WS_URL` | Yes | `ws://localhost:8000` |
| `NEXT_PUBLIC_APP_URL` | Yes | `http://localhost:3000` |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | No | Google Search Console token |

> Use `wss://` for `NEXT_PUBLIC_WS_URL` in production.

Templates: `docs/vercel-env.example`, `docs/render-env.example`

---

## 17. Operational tasks

### Run cleanup worker

Soft-deletes expired notes and removes stale access sessions:

```bash
cd backend
python -m app.scripts.cleanup
```

In production, schedule via cron (e.g. cron-job.org) or run manually. Render free tier has no built-in cron.

### Run migrations manually

```bash
cd backend
export DATABASE_URL="postgresql+asyncpg://..."
alembic upgrade head
```

### Check API health

```bash
curl https://quickpad-api.onrender.com/api/health
# {"status":"ok","app":"QuickPad"}
```

---

## 18. SDLC and agent pipeline

QuickPad uses a structured agent pipeline for large features. Configuration lives in `.cursor/agents/` and `.cursor/rules/sdlc-routing.mdc`.

### Pipeline stages

| Stage | Agent | Output |
|-------|-------|--------|
| 1 | requirements-agent | `docs/handoffs/active/01-requirements.md` |
| 2 | scope-analyst | `02-scope.md` |
| 3 | impact-analyst | `03-impact.md` |
| 4 | implementer | `04-implementation.md` + code |
| 5 | test-agent | `05-test-report.md` + tests |
| 6 | ship-agent | `06-ship-report.md` |

Small changes (bug fixes, UI tweaks) skip the pipeline and are implemented directly.

---

## 19. Feature status and history

### Currently implemented

- [x] Instant note creation (random + custom URLs)
- [x] Real-time collaborative editing (Yjs + WebSocket)
- [x] Redis pub/sub for multi-instance sync
- [x] Password protection with JWT sessions
- [x] Read-only links and note-level read-only mode
- [x] Note expiration with cleanup worker
- [x] Offline editing (IndexedDB)
- [x] Soft delete
- [x] Rate limiting
- [x] SEO for homepage
- [x] Export note as `.txt` / copy to clipboard
- [x] Docker Compose for local backend stack
- [x] Split deployment (Vercel + Render + Neon + Upstash)

### Removed / not implemented

These were in early requirements or the initial migration but were removed or never built:

| Feature | Status |
|---------|--------|
| Version history | Removed in migration 002 |
| Burn-after-reading | Removed in migration 003 |
| Management tokens | Removed in migration 003 (open-link model instead) |
| Markdown preview | Not implemented (editor is plain text) |
| User accounts / OAuth | Out of scope |
| Recent notes on homepage | Not implemented |

---

## 20. Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| API 502 / slow first load | Render cold start | Wait 30–60s or upgrade plan |
| WebSocket fails | Wrong WS URL or API asleep | Use `wss://`; ensure API is awake |
| CORS errors | Origin mismatch | Set `CORS_ORIGINS` to exact frontend URL (no trailing slash) |
| Share links wrong host | Missing app URL | Set `NEXT_PUBLIC_APP_URL` on Vercel |
| DB connection fails | Bad Neon URL | Use pooled URL; check `sslmode=require` |
| Redis connection fails | Non-TLS URL in prod | Use Upstash `rediss://` URL |
| Password gate loops | Expired JWT | Re-enter password; check `ACCESS_TOKEN_EXPIRE_MINUTES` |
| Edits not syncing | WS disconnected | Check connection indicator; verify Redis is running |
| `DATABASE_URL` placeholder error | Example URL in env | Copy real connection string from Neon console |

---

## Quick reference

```bash
# Start everything locally
docker compose up --build          # backend + postgres + redis
cd frontend && npm run dev         # frontend on :3000

# Test
cd backend && pytest
cd frontend && npm test
cd frontend && npm run test:e2e

# Deploy migrations (production)
cd backend && alembic upgrade head

# Cleanup expired notes
cd backend && python -m app.scripts.cleanup
```

---

*Last updated: 2026-07-26. Generated from the QuickPad monorepo source.*
