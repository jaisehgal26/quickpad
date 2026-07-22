#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

python - <<'PY'
from urllib.parse import urlparse

from app.core.config import settings

host = urlparse(settings.database_url).hostname
if not host:
    raise SystemExit("DATABASE_URL is missing a hostname. Remove quotes and verify the Neon pooled URL.")
print(f"Connecting to database host: {host}")
PY

alembic upgrade head
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
