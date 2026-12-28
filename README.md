# QuickPad

**Write together. Share with a link.**

A fast, private collaborative notepad with no account required. Create notes instantly, collaborate in real time via Yjs, and control access with optional passwords and read-only links.

**Live:** https://quickpad.jaisehgal.com

## Features

- Instant note creation (random or custom URLs)
- Real-time collaboration (Yjs + CodeMirror 6 + WebSockets)
- Redis pub/sub for multi-instance WebSocket sync
- Password protection with 1-hour unlock sessions
- Read-only mode (backend-enforced)
- Offline editing with IndexedDB recovery
- Copy all / export as `.txt`
- Create-on-404 for missing note URLs
- Optional expiration with cleanup worker
- Docker Compose for local development

## Architecture

```
frontend/     Next.js App Router, TypeScript, Tailwind, UI Kit, CodeMirror 6, Yjs
backend/      FastAPI, SQLAlchemy 2, Alembic, y-py
PostgreSQL    Notes, Yjs updates, access sessions
Redis         WebSocket pub/sub, rate limiting
```

## Security model

| Access | Who can use the note |
|--------|----------------------|
| Open link | Anyone with the URL can view, edit, and delete |
| Password protected | Anyone who knows the password (1-hour unlock session) |
| Read-only link | View only via `?view=readonly&token=...` |

## Quick start (Docker)

```bash
docker compose up --build
cd frontend && npm install && npm run dev
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- API health: http://localhost:8000/api/health

## Documentation

| Doc | Description |
|-----|-------------|
| [docs/README.md](docs/README.md) | Documentation index |
| [docs/architecture.md](docs/architecture.md) | System overview and data flow |
| [docs/database.md](docs/database.md) | PostgreSQL schema and migrations |
| [docs/backend.md](docs/backend.md) | FastAPI backend guide |
| [docs/frontend.md](docs/frontend.md) | Next.js frontend guide |
| [docs/api.md](docs/api.md) | REST and WebSocket API reference |
| [docs/services.md](docs/services.md) | Postgres, Redis, Vercel, Render, Neon, Upstash |
| [docs/deployment.md](docs/deployment.md) | Production deployment guide |

## Testing

```bash
cd backend && pytest                    # API tests
cd frontend && npm test                   # Unit tests
cd frontend && npm run test:e2e           # E2E (starts backend + frontend)
```

## Deployment

Free-tier split: Vercel (frontend) + Render (API) + Neon (Postgres) + Upstash (Redis).

See [docs/deployment.md](docs/deployment.md) for step-by-step setup.

## License

MIT
