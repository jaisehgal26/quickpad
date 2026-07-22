# QuickPad Backend

FastAPI REST + WebSocket API.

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

Requires `quickpad_test` database or Docker Compose.

## Cleanup

```bash
python -m app.scripts.cleanup
```
