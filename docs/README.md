# QuickPad Documentation

QuickPad is a privacy-focused collaborative online notepad. No account required — create a note, share the URL, and write together in real time.

**Production:** https://quickpad.jaisehgal.com

---

## Documentation index

| Document | Description |
|----------|-------------|
| [architecture.md](./architecture.md) | System overview, data flow, security model, monorepo layout |
| [database.md](./database.md) | PostgreSQL schema, tables, columns, migrations, relationships |
| [backend.md](./backend.md) | FastAPI backend: layers, services, config, WebSocket, cleanup |
| [frontend.md](./frontend.md) | Next.js frontend: routes, components, state, lib modules |
| [api.md](./api.md) | REST API and WebSocket protocol reference |
| [services.md](./services.md) | External services: Postgres, Redis, Neon, Upstash, Vercel, Render |
| [deployment.md](./deployment.md) | Full production deployment guide |
| [DEPLOY-QUICKSTART.md](./DEPLOY-QUICKSTART.md) | Short deploy checklist |

## Quick start

```bash
# Docker (backend + Postgres + Redis)
docker compose up --build

# Frontend (separate terminal)
cd frontend && npm install && npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- Health check: http://localhost:8000/api/health

## Guides

| Document | Description |
|----------|-------------|
| [project-guide.md](./project-guide.md) | **Complete project reference** — frontend, backend, DB, Redis, WebSockets, deployment |
| [architecture.md](./architecture.md) | High-level architecture overview |
| [deployment.md](./deployment.md) | Production deployment (Vercel + Render + Neon + Upstash) |
| [DEPLOY-QUICKSTART.md](./DEPLOY-QUICKSTART.md) | Short deploy checklist |

## Repo layout

```
quickpad/
├── backend/           # FastAPI REST + WebSocket API
├── frontend/          # Next.js App Router UI
├── docs/              # Project documentation (this folder)
├── docker-compose.yml # Local Postgres, Redis, backend
├── render.yaml        # Render Blueprint for API
└── .cursor/rules/     # Cursor AI coding rules
```

## Stack summary

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, UI Kit, CodeMirror 6, Yjs |
| Backend | FastAPI, SQLAlchemy 2 (async), Alembic, y-py |
| Database | PostgreSQL 16 (Neon in production) |
| Cache / PubSub | Redis 7 (Upstash in production) |
| Real-time | WebSockets + Yjs CRDT + Redis pub/sub |
| Hosting | Vercel (frontend) + Render (API) |

## SDLC handoffs

The `handoffs/` folder contains historical SDLC pipeline artifacts from the initial build. **Do not treat them as the current product spec.** For current behavior, use the docs listed above.

## Keeping docs updated

When you change backend logic, frontend behavior, database schema, API contracts, or external service configuration, update the relevant doc in the same PR/commit. See `.cursor/rules/documentation.mdc` for the full maintenance checklist.
