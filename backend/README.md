# QuickPad Backend

FastAPI REST + WebSocket API.

See [docs/backend.md](../docs/backend.md) for full documentation.

## Setup (Docker recommended)

```bash
docker compose up backend
```

## Local setup

Requires Python 3.11+ and PostgreSQL + Redis.

```bash
python -m venv .venv
.venv\Scripts\Activate.ps1   # Windows
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

## Tests

```bash
pytest
```

## Cleanup worker

```bash
python -m app.scripts.cleanup
```
