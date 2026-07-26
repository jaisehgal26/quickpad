# QuickPad Architecture

## Overview

QuickPad is a monorepo with two deployable applications:

| App | Path | Role |
|-----|------|------|
| **Backend** | `backend/` | FastAPI REST API + WebSocket server |
| **Frontend** | `frontend/` | Next.js App Router UI |

External services:

| Service | Purpose |
|---------|---------|
| **PostgreSQL** | Persistent storage for notes, Yjs updates, sessions |
| **Redis** | Rate limiting + WebSocket pub/sub across API instances |

```
┌─────────────┐     HTTPS/WSS      ┌─────────────┐
│   Browser   │ ◄────────────────► │   Render    │
│  (Next.js)  │                    │  (FastAPI)  │
└─────────────┘                    └──────┬──────┘
                                          │
                         ┌────────────────┼────────────────┐
                         ▼                ▼                ▼
                    ┌─────────┐     ┌─────────┐     ┌─────────┐
                    │  Neon   │     │ Upstash │     │ Vercel  │
                    │ Postgres│     │  Redis  │     │ (static │
                    │         │     │         │     │  + SSR) │
                    └─────────┘     └─────────┘     └─────────┘
```

## Core concepts

### Capability-based access (no user accounts)

QuickPad has no login system. Access is determined by what you know:

| Mechanism | Who gets access | Storage |
|-----------|-----------------|---------|
| **Open URL** | Anyone with `/{slug}` — full read/write/delete | Public slug |
| **Password** | Anyone who knows the password — 1-hour JWT session | `sessionStorage` on client |
| **Read-only link** | Anyone with `?view=readonly&token=...` — view only | Token hash in DB |

### Real-time collaboration

- One **Yjs document** per note (`content` text field)
- **CodeMirror 6** binds to Yjs on the frontend
- **WebSocket** relays Yjs binary updates between clients
- **Redis pub/sub** broadcasts updates across multiple API instances
- **PostgreSQL** persists incremental Yjs updates + periodic compaction to snapshot
- **IndexedDB** (`y-indexeddb`) provides offline recovery per slug

### Note lifecycle

1. **Create** — random slug (`calm-river-a3f2`) or custom slug
2. **Edit** — real-time collab via WebSocket; REST for metadata (title, password, etc.)
3. **Expire** — optional `expires_at`; cleanup worker soft-deletes
4. **Delete** — soft delete via `deleted_at`; slug remains reserved until hard purge

---

## Backend architecture

### Layering

```
HTTP/WS request
  → route handler       # parse input, auth, HTTP status
  → service             # business logic
  → ORM / repository    # database access
```

| Layer | Path | Responsibility |
|-------|------|----------------|
| Routes | `app/api/routes/` | Thin HTTP/WS handlers |
| Dependencies | `app/api/dependencies.py` | DI, auth resolution, rate limits |
| Services | `app/services/` | Business rules and orchestration |
| Models | `app/db/models/` | SQLAlchemy entities |
| Schemas | `app/schemas/` | Pydantic request/response models |
| Core | `app/core/` | Config, security, rate limiting, logging |
| WebSocket | `app/websocket/` | Connection manager, protocol, Redis relay |

### Services

| Service | File | Purpose |
|---------|------|---------|
| `NoteService` | `note_service.py` | CRUD, slugs, passwords, expiration, soft delete |
| `AccessService` | `access_service.py` | Resolve read/write permission from JWT or readonly token |
| `CollaborationService` | `collaboration_service.py` | Yjs document state, updates, compaction |
| `CleanupService` | `cleanup_service.py` | Expired notes and stale session cleanup |

### Request lifecycle (REST)

```
Client → CORS middleware → route → dependency (auth/rate limit) → service → DB → response
```

### WebSocket lifecycle

```
Client connects → auth JSON message → access check → send Yjs snapshot → auth_ok
  → binary updates relayed locally + Redis → async persist to Postgres
```

See [backend.md](./backend.md) and [api.md](./api.md) for details.

---

## Frontend architecture

### Layering

```
Page (Server Component)
  → Client component (NoteEditorPage)
    → lib/api (REST)
    → lib/collaboration (Yjs + WebSocket)
    → components (editor, header, dialogs)
    → lib/storage (tokens, session ID)
```

| Layer | Path | Responsibility |
|-------|------|----------------|
| App Router | `app/` | Routes, layouts, metadata |
| Components | `components/` | UI: editor, notes, layout, ui primitives |
| Lib | `lib/` | API client, collab, storage, validation, SEO |

### State management

No global store (Zustand/React Query are installed but unused). State is:

- **React `useState`** in `NoteEditorPage` for note metadata, dialogs, presence
- **`NoteCollaboration` class** for Yjs + WebSocket (callbacks push into React)
- **`sessionStorage`** for password unlock tokens (1-hour TTL)
- **`localStorage`** for collab session ID and display name

See [frontend.md](./frontend.md) for component and route details.

---

## Security model

| Concern | Backend | Frontend |
|---------|---------|----------|
| Auth | JWT (HS256) after password unlock; readonly token hash | `sessionStorage` access token |
| Passwords | Argon2 hash | Never stored client-side |
| Rate limiting | Redis sliding window | — |
| CORS | Configurable origins; `*.vercel.app` in production | — |
| Note size | Max 1 MB per Yjs update | — |

### Access resolution order

1. Note exists and not soft-deleted → else **404**
2. Note not expired → else **410**
3. If password-protected: valid JWT required → else **401**
4. If `readonly_token` query param matches hash → read-only
5. Otherwise → read-write (open note)

---

## Data flow: editing a note

```
1. User opens /my-note
2. Frontend: GET /api/notes/my-note → metadata + content snapshot
3. Frontend: WebSocket /ws/notes/my-note → auth → receive Yjs state
4. User types → Yjs update → WebSocket (binary) → backend
5. Backend: broadcast to other clients + publish Redis + persist async
6. Other clients: receive update → apply to Yjs → CodeMirror re-renders
```

---

## Monorepo boundaries

| Change type | Location |
|-------------|----------|
| API, DB, WebSocket | `backend/` only |
| UI, client logic | `frontend/` only |
| Schema changes | `backend/alembic/versions/` + `docs/database.md` |
| API contract changes | `backend/app/api/` + `frontend/lib/api.ts` + `docs/api.md` |
| Deploy config | `render.yaml`, `frontend/vercel.json`, `docs/deployment.md` |

---

## Testing

| Layer | Location | Tool |
|-------|----------|------|
| API | `backend/tests/` | pytest + httpx |
| Frontend unit | `frontend/tests/` | Vitest |
| E2E | `frontend/playwright/` | Playwright |

---

## Related docs

- [database.md](./database.md) — schema and migrations
- [backend.md](./backend.md) — backend deep dive
- [frontend.md](./frontend.md) — frontend deep dive
- [api.md](./api.md) — REST and WebSocket reference
- [services.md](./services.md) — Postgres, Redis, hosting
- [deployment.md](./deployment.md) — production setup
