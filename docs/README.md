# QuickPad Documentation

Privacy-focused collaborative notes — no account required.

## Repo layout

```
quickpad/
├── frontend/          # Next.js App Router
├── backend/           # FastAPI + Alembic
├── docker-compose.yml
├── docs/
└── .cursor/
```

## Stack

| Layer | Tech | Location |
|-------|------|----------|
| API | FastAPI, SQLAlchemy 2, y-py, Redis | `backend/` |
| Web | Next.js, TypeScript, Tailwind, shadcn/ui, Yjs, CodeMirror 6 | `frontend/` |
| DB | PostgreSQL | Docker / local |
| Cache/PubSub | Redis | Docker / local |

## Commands

```bash
# Docker (recommended)
docker compose up --build

# Backend
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1   # Windows
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev
```

## SDLC pipeline

See [handoffs/README.md](./handoffs/README.md).
