# QuickPad — Split deployment (Vercel + Render + Neon + Upstash)

Production frontend: **https://quickpad.jaisehgal.com** (Vercel custom domain)

| Part | Platform | Notes |
|------|----------|-------|
| Frontend | [Vercel](https://vercel.com) | `quickpad.jaisehgal.com` — always on |
| Backend | [Render](https://render.com) | Free tier sleeps after ~15 min idle |
| Postgres | [Neon](https://neon.tech) | Wakes on connect |
| Redis | [Upstash](https://upstash.com) | Serverless, TLS |

> **WebSocket caveat:** Render's free tier spins down when idle. The first visitor after sleep waits ~30–60s for cold start; real-time collaboration may disconnect until the API is awake.

## 1. Neon (Postgres)

1. Create a project at [console.neon.tech](https://console.neon.tech).
2. Copy the **connection string** (pooled recommended for serverless).
3. Neon may give `postgres://...` — the backend normalizes this to `postgresql+asyncpg://` automatically.
4. Ensure SSL is enabled (Neon requires it; append `?sslmode=require` if not present).

**Example:**
```
postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require
```

## 2. Upstash (Redis)

1. Create a Redis database at [console.upstash.com](https://console.upstash.com).
2. Copy the **TLS** URL (`rediss://...`).

**Example:**
```
rediss://default:token@xxx.upstash.io:6379
```

## 3. Render (Backend API)

### Option A — Blueprint (`render.yaml`)

1. Push this repo to GitHub.
2. In Render: **New → Blueprint** → connect the repo.
3. `CORS_ORIGINS` and `FRONTEND_URL` default to `https://quickpad.jaisehgal.com` in `render.yaml`.

### Option B — Manual web service

| Setting | Value |
|---------|-------|
| Root Directory | `backend` |
| Runtime | Python 3 |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `bash scripts/start.sh` |
| Health Check Path | `/api/health` |

### Environment variables (Render)

```env
APP_ENV=production
DATABASE_URL=<Neon connection string>
REDIS_URL=<Upstash rediss:// URL>
JWT_SECRET=<random 64-char secret>
MANAGEMENT_TOKEN_PEPPER=<random 64-char secret>
CORS_ORIGINS=https://quickpad.jaisehgal.com
FRONTEND_URL=https://quickpad.jaisehgal.com
```

Generate secrets:
```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

After deploy, note your API URL: `https://quickpad-api.onrender.com` (or your chosen Render service name).

## 4. Vercel (Frontend)

1. Import the repo at [vercel.com/new](https://vercel.com/new).
2. Set **Root Directory** to `frontend`.
3. Framework preset: **Next.js** (auto-detected).

### Custom domain (`quickpad.jaisehgal.com`)

1. In the Vercel project: **Settings → Domains → Add**.
2. Enter `quickpad.jaisehgal.com`.
3. At your DNS provider (for `jaisehgal.com`), add the record Vercel shows — typically:
   - **Type:** `CNAME`
   - **Name:** `quickpad`
   - **Value:** `cname.vercel-dns.com`
4. Wait for DNS propagation and Vercel's SSL certificate to issue (usually a few minutes).

### Environment variables (Vercel)

```env
NEXT_PUBLIC_API_URL=https://quickpad-api.onrender.com
NEXT_PUBLIC_WS_URL=wss://quickpad-api.onrender.com
NEXT_PUBLIC_APP_URL=https://quickpad.jaisehgal.com
```

> Use `wss://` (not `ws://`) for production WebSockets.  
> `NEXT_PUBLIC_APP_URL` must match your custom domain — share links and redirects use this value.

5. Deploy after env vars and domain are configured.

### Vercel preview deployments

The backend allows `https://*.vercel.app` origins in production, so preview URLs still work without adding them to `CORS_ORIGINS`.

## 5. Run migrations

Migrations run automatically on every Render deploy via `backend/scripts/start.sh` (`alembic upgrade head` before uvicorn).

To run manually:
```bash
cd backend
export DATABASE_URL="postgresql+asyncpg://..."
alembic upgrade head
```

## 6. Verify

1. Open `https://quickpad.jaisehgal.com`
2. Create a note
3. Check `https://quickpad-api.onrender.com/api/health` → `{"status":"ok"}`
4. Open the note in two tabs — collaboration should sync when the API is awake
5. Copy a share link — it should use `https://quickpad.jaisehgal.com/your-slug`

## 7. Optional: cleanup cron

Expired notes and burn-after-reading cleanup is not automatic on Render free tier. Options:

- Run locally on a schedule pointing at production `DATABASE_URL`
- Use [cron-job.org](https://cron-job.org) to hit a protected endpoint (not implemented yet)
- Upgrade Render or add a separate cron worker

```bash
cd backend
python -m app.scripts.cleanup
```

## Environment reference

### Backend (`backend/.env.example`)

See `backend/.env.example` for all variables. Production differs mainly in:

- `APP_ENV=production`
- `DATABASE_URL` — Neon pooled URL
- `REDIS_URL` — Upstash `rediss://` URL
- `CORS_ORIGINS` / `FRONTEND_URL` — `https://quickpad.jaisehgal.com`

### Frontend (`frontend/.env.example`)

- `NEXT_PUBLIC_API_URL` — Render HTTPS URL
- `NEXT_PUBLIC_WS_URL` — same host with `wss://`
- `NEXT_PUBLIC_APP_URL` — `https://quickpad.jaisehgal.com` (share links)

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| API 502 / slow first load | Render cold start — wait or upgrade plan |
| WebSocket fails | Ensure `NEXT_PUBLIC_WS_URL` uses `wss://` and API is awake |
| CORS errors | Set `CORS_ORIGINS` to `https://quickpad.jaisehgal.com` (no trailing slash) |
| Share links wrong host | Set `NEXT_PUBLIC_APP_URL=https://quickpad.jaisehgal.com` on Vercel |
| DB connection fails | Use Neon pooled URL; check `sslmode=require` |
| Redis connection fails | Use Upstash TLS URL (`rediss://`) |
| Custom domain not working | Confirm CNAME points to Vercel; check SSL status in Vercel Domains |

## Local development

Unchanged — use Docker Compose or local Postgres/Redis. See [README](../README.md).
