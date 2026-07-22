# QuickPad

**Write together. Share with a link.**

A fast, private collaborative notepad with no account required. Create notes instantly, collaborate in real time via Yjs, and control access with passwords, read-only links, expiration, and burn-after-reading.

## Features

- Instant note creation (random or custom URLs)
- Real-time collaboration (Yjs + CodeMirror 6 + WebSockets)
- Redis pub/sub for multi-instance WebSocket sync
- Password protection with Argon2 hashing
- Read-only mode (backend-enforced)
- Version history with restore
- Markdown preview (sanitized)
- Offline editing with IndexedDB recovery
- Expiration and burn-after-reading
- Docker Compose for local development

## Architecture

```
frontend/     Next.js App Router, TypeScript, Tailwind, shadcn-style UI
backend/      FastAPI, SQLAlchemy 2, Alembic, y-py
PostgreSQL    Notes, versions, Yjs updates
Redis         WebSocket pub/sub, rate limiting
```

## Security model

| Token | Purpose |
|-------|---------|
| Management token | Issued on note creation; stored hashed in DB; raw token in `localStorage` |
| Access JWT | Short-lived token after password unlock |
| Read-only token | Shared via `?view=readonly&token=...` |

WebSocket connections authenticate via first-message auth payload.

## Quick start (Docker)

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- API health: http://localhost:8000/api/health

## Local development

### Prerequisites

- Node.js 20+
- Python 3.11+
- PostgreSQL 16
- Redis 7

### Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

## Testing

```bash
# Backend
cd backend && pytest

# Frontend unit
cd frontend && npm test

# E2E (starts backend + frontend)
cd frontend && npm run test:e2e
```

## Environment variables

See `backend/.env.example` and `frontend/.env.example`.

## Deployment (Vercel + Render + Neon + Upstash)

Free-tier split deployment: frontend on Vercel at **https://quickpad.jaisehgal.com**, API on Render, Postgres on Neon, Redis on Upstash.

See **[docs/deployment.md](docs/deployment.md)** for step-by-step setup, env vars, and troubleshooting.

Quick reference:

| Service | Env vars |
|---------|----------|
| Render (backend) | `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `CORS_ORIGINS=https://quickpad.jaisehgal.com`, `FRONTEND_URL=https://quickpad.jaisehgal.com` |
| Vercel (frontend) | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_APP_URL=https://quickpad.jaisehgal.com` |

Use `render.yaml` for one-click Render setup. Set Vercel **Root Directory** to `frontend`.

## Yjs synchronization

- One Yjs document per note (`content` text field)
- Incremental updates stored in `yjs_updates` table
- Periodic compaction to `content_snapshot`
- Redis pub/sub broadcasts updates across backend instances

## Burn-after-reading

When armed, the first non-creator content access atomically triggers burn. After a grace period, the note and all related data are permanently deleted.

## Cleanup worker

```bash
cd backend
python -m app.scripts.cleanup
```

Run as a cron job in production for expired/burned notes and stale sessions.

## License

MIT
