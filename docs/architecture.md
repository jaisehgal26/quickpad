# QuickPad Architecture

## Overview

QuickPad is a monorepo with two deployable apps:

- **`backend/`** — FastAPI REST + WebSocket API
- **`frontend/`** — Next.js App Router UI

Redis provides pub/sub for multi-instance WebSocket sync. PostgreSQL stores notes, versions, and Yjs updates.

## Backend (`backend/`)

### Layering

```
HTTP/WS request
  → route handler       # parse input, auth, HTTP status
  → service             # business logic
  → repository / ORM    # database access
```

- **Routes** — `app/api/routes/` — thin handlers
- **Services** — `app/services/` — orchestration and rules
- **Models** — `app/db/models/` — SQLAlchemy entities
- **Schemas** — `app/schemas/` — Pydantic models
- **Core** — `app/core/` — config, security, rate limiting
- **WebSocket** — `app/websocket/` — manager, protocol, Redis adapter

### API conventions

- REST under `/api/`
- WebSocket at `/ws/notes/{slug}`
- Settings via `pydantic-settings`
- Errors mapped to HTTP status in routes

## Frontend (`frontend/`)

### Layering

```
Page (Server Component where possible)
  → lib/api client
  → components (Client Components for editor/collab)
  → hooks / stores
```

- **App Router** — `app/` — routes and layouts
- **Components** — `components/` — editor, notes, presence, ui
- **Lib** — `lib/` — API, WebSocket, Yjs, storage, validation

## Cross-cutting concerns

| Concern | Backend | Frontend |
|---------|---------|----------|
| Auth | Capability tokens, JWT | localStorage management token, sessionStorage access JWT |
| Collaboration | Yjs via y-py, Redis pub/sub | Yjs + CodeMirror + y-indexeddb |
| Env | `backend/.env` | `frontend/.env.local` |

## Testing

| Layer | Location | Tooling |
|-------|----------|---------|
| API | `backend/tests/` | pytest, httpx |
| Web | `frontend/tests/` | Vitest |
| E2E | `frontend/playwright/` | Playwright |
