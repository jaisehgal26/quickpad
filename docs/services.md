# QuickPad External Services

All external services used by QuickPad in development and production.

---

## Overview

| Service | Local (Docker) | Production | Purpose |
|---------|----------------|------------|---------|
| **PostgreSQL** | `postgres:16-alpine` on port 5432 | [Neon](https://neon.tech) | Primary database |
| **Redis** | `redis:7-alpine` on port 6379 | [Upstash](https://upstash.com) | Rate limiting + WS pub/sub |
| **Frontend hosting** | `npm run dev` on port 3000 | [Vercel](https://vercel.com) | Next.js SSR/static |
| **API hosting** | Docker / `uvicorn` on port 8000 | [Render](https://render.com) | FastAPI + WebSocket |
| **DNS** | — | Custom domain | `quickpad.jaisehgal.com` |

---

## PostgreSQL

### Role in QuickPad

- Stores notes, Yjs updates, access sessions
- Accessed via SQLAlchemy 2 async (`asyncpg` driver)
- Migrations via Alembic

### Local (Docker Compose)

```yaml
# docker-compose.yml
postgres:
  image: postgres:16-alpine
  ports: ["5432:5432"]
  environment:
    POSTGRES_USER: quickpad
    POSTGRES_PASSWORD: quickpad
    POSTGRES_DB: quickpad
```

Connection string:
```
postgresql+asyncpg://quickpad:quickpad@localhost:5432/quickpad
```

### Production (Neon)

- **Project:** `quickpad`
- **Region:** AWS US East 1
- **Connection:** Use **pooled** connection string (hostname ends with `-pooler`)
- **SSL:** Required (`?sslmode=require`)
- **URL format:** `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require`
- Backend auto-converts `postgres://` and `postgresql://` to `postgresql+asyncpg://`

### Neon features used

| Feature | Used? | Notes |
|---------|-------|-------|
| Serverless Postgres | Yes | Scale-to-zero on free tier |
| Connection pooling | Yes | Required for Render serverless |
| Branching | Optional | Can reset DB for fresh start |
| Autoscaling | Yes | 0.25–2 CU |

### Console

https://console.neon.tech → project **quickpad**

---

## Redis

### Role in QuickPad

1. **Rate limiting** — sliding-window counters for note creation, slug checks, password attempts
2. **WebSocket pub/sub** — relay Yjs updates and awareness across multiple API instances

Channels: `note:{slug}` (pattern subscribe `note:*`)

### Local (Docker Compose)

```yaml
redis:
  image: redis:7-alpine
  ports: ["6379:6379"]
```

Connection string:
```
redis://localhost:6379/0
```

### Production (Upstash)

- **Protocol:** TLS required — use `rediss://` (note double `s`)
- **Format:** `rediss://default:TOKEN@xxx.upstash.io:6379`
- Serverless; no persistent connection required

### Fallback behavior

If Redis is unavailable:
- Rate limiting falls back to in-memory sliding window (per process)
- WebSocket pub/sub fails silently — single-instance relay still works locally

### Console

https://console.upstash.com

---

## Vercel (Frontend)

### Role

Hosts the Next.js frontend at **https://quickpad.jaisehgal.com**

### Configuration

| Setting | Value |
|---------|-------|
| Root Directory | `frontend` |
| Framework | Next.js (auto-detected) |
| Build | `npm run build` |
| Config file | `frontend/vercel.json` |

### Environment variables

```env
NEXT_PUBLIC_API_URL=https://quickpad-api.onrender.com
NEXT_PUBLIC_WS_URL=wss://quickpad-api.onrender.com
NEXT_PUBLIC_APP_URL=https://quickpad.jaisehgal.com
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=<optional>
```

### Custom domain

- Domain: `quickpad.jaisehgal.com`
- DNS: CNAME `quickpad` → `cname.vercel-dns.com`
- Preview deployments: `https://*.vercel.app` allowed by backend CORS regex

### Console

https://vercel.com → project **quickpad**

---

## Render (Backend API)

### Role

Hosts FastAPI + WebSocket at **https://quickpad-api.onrender.com**

### Configuration

| Setting | Value |
|---------|-------|
| Root Directory | `backend` |
| Runtime | Python 3.11 |
| Build | `pip install -r requirements.txt` |
| Start | `bash scripts/start.sh` (migrations + uvicorn) |
| Health check | `/api/health` |
| Blueprint | `render.yaml` |

### Environment variables

```env
APP_ENV=production
DATABASE_URL=<Neon pooled URL>
REDIS_URL=<Upstash rediss:// URL>
JWT_SECRET=<random 64-char secret>
CORS_ORIGINS=https://quickpad.jaisehgal.com
FRONTEND_URL=https://quickpad.jaisehgal.com
```

Generate secrets:
```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

### Free tier caveats

- **Cold start:** ~30–60s after 15 min idle
- **WebSocket:** May disconnect during spin-down; reconnects when API wakes
- **No cron:** Cleanup worker must be scheduled externally

### Console

https://dashboard.render.com

---

## Service interaction diagram

```
User Browser
    │
    ├── HTTPS ──► Vercel (Next.js)
    │                 │
    │                 └── NEXT_PUBLIC_API_URL ──► Render (FastAPI)
    │                                              │
    │                                              ├──► Neon (Postgres)
    │                                              └──► Upstash (Redis)
    │
    └── WSS ────► Render (WebSocket /ws/notes/{slug})
                      │
                      ├──► Neon (persist Yjs updates)
                      └──► Upstash (pub/sub to other instances)
```

---

## Environment variable reference

### Backend (`backend/.env.example`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `APP_ENV` | No | `development` | `production` enables stricter CORS |
| `APP_NAME` | No | `QuickPad` | Display name |
| `DATABASE_URL` | **Yes** | — | Postgres connection string |
| `REDIS_URL` | **Yes** | — | Redis connection string |
| `JWT_SECRET` | **Yes** | — | JWT signing + token hashing |
| `CORS_ORIGINS` | No | `http://localhost:3000` | Comma-separated allowed origins |
| `FRONTEND_URL` | No | `http://localhost:3000` | Base URL for generated note links |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | `60` | JWT lifetime after password unlock |
| `PASSWORD_ATTEMPT_LIMIT` | No | `5` | Max unlock attempts per window |
| `PASSWORD_ATTEMPT_WINDOW_SECONDS` | No | `900` | Unlock rate limit window (15 min) |
| `MAX_NOTE_SIZE_BYTES` | No | `1048576` | Max Yjs update size (1 MB) |
| `MAX_TITLE_LENGTH` | No | `200` | Title truncation limit |
| `YJS_COMPACTION_THRESHOLD` | No | `100` | Auto-compact after N pending updates |

### Frontend (`frontend/.env.example`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:8000` | REST API base URL |
| `NEXT_PUBLIC_WS_URL` | No | `ws://localhost:8000` | WebSocket base URL |
| `NEXT_PUBLIC_APP_URL` | No | `https://quickpad.jaisehgal.com` | Canonical URL for SEO and share links |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | No | — | Google Search Console meta tag |

---

## Cleanup worker (not a hosted service)

Expired notes are not auto-deleted by the API process. Run manually or via external cron:

```bash
cd backend
python -m app.scripts.cleanup
```

Requires `DATABASE_URL` pointing at the target database.

---

## Related docs

- [deployment.md](./deployment.md) — step-by-step production setup
- [DEPLOY-QUICKSTART.md](./DEPLOY-QUICKSTART.md) — short deploy checklist
- [database.md](./database.md) — what Postgres stores
- [architecture.md](./architecture.md) — how services connect
