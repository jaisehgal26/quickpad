# QuickPad — Split Deployment

Production frontend: **https://quickpad.jaisehgal.com**

| Part | Platform | Notes |
|------|----------|-------|
| Frontend | [Vercel](https://vercel.com) | Always on |
| Backend | [Render](https://render.com) | Free tier sleeps after ~15 min idle |
| Postgres | [Neon](https://neon.tech) | Scale-to-zero |
| Redis | [Upstash](https://upstash.com) | Serverless, TLS |

> **WebSocket caveat:** Render free tier spins down when idle. First visitor after sleep waits ~30–60s for cold start.

See [services.md](./services.md) for detailed service configuration.

---

## 1. Neon (Postgres)

1. Create a project at [console.neon.tech](https://console.neon.tech).
2. Copy the **pooled** connection string (hostname ends with `-pooler`).
3. Append `?sslmode=require` if not present.
4. Backend auto-converts `postgres://` → `postgresql+asyncpg://`.

**Current tables:** `notes`, `yjs_updates`, `note_access_sessions`, `alembic_version`

---

## 2. Upstash (Redis)

1. Create a Redis database at [console.upstash.com](https://console.upstash.com).
2. Copy the **TLS** URL (`rediss://...`).

---

## 3. Render (Backend API)

### Option A — Blueprint (`render.yaml`)

1. Push repo to GitHub.
2. Render: **New → Blueprint** → connect repo.
3. Fill in `DATABASE_URL` and `REDIS_URL` when prompted.

### Option B — Manual

| Setting | Value |
|---------|-------|
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `bash scripts/start.sh` |
| Health Check Path | `/api/health` |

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

Migrations run automatically on deploy via `scripts/start.sh`.

---

## 4. Vercel (Frontend)

1. Import repo at [vercel.com/new](https://vercel.com/new).
2. **Root Directory:** `frontend`
3. Add environment variables:

```env
NEXT_PUBLIC_API_URL=https://quickpad-api.onrender.com
NEXT_PUBLIC_WS_URL=wss://quickpad-api.onrender.com
NEXT_PUBLIC_APP_URL=https://quickpad.jaisehgal.com
```

4. **Custom domain:** Settings → Domains → Add `quickpad.jaisehgal.com`
5. DNS: CNAME `quickpad` → `cname.vercel-dns.com`

Preview deployments (`*.vercel.app`) work without extra CORS config.

---

## 5. Verify

- [ ] `https://quickpad.jaisehgal.com` loads
- [ ] Create a note → URL is `https://quickpad.jaisehgal.com/your-slug`
- [ ] `https://quickpad-api.onrender.com/api/health` → `{"status":"ok"}`
- [ ] Open note in two tabs — collaboration syncs
- [ ] Share link uses correct domain

---

## 6. Cleanup cron (optional)

Expired notes are not auto-deleted by the API. Schedule externally:

```bash
cd backend
python -m app.scripts.cleanup
```

Options: cron-job.org, local cron with production `DATABASE_URL`, or Render cron worker.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| API 502 / slow first load | Render cold start — wait or upgrade |
| WebSocket fails | Use `wss://`; ensure API is awake |
| CORS errors | `CORS_ORIGINS=https://quickpad.jaisehgal.com` (no trailing slash) |
| Share links wrong host | `NEXT_PUBLIC_APP_URL=https://quickpad.jaisehgal.com` on Vercel |
| DB connection fails | Neon pooled URL with `sslmode=require` |
| Redis fails | Upstash TLS URL (`rediss://`) |

---

## Env file references

- Frontend: `frontend/.env.example`, `docs/vercel-env.example`
- Backend: `backend/.env.example`, `docs/render-env.example`
- Full service details: [services.md](./services.md)

## Local development

```bash
docker compose up --build          # backend + Postgres + Redis
cd frontend && npm run dev         # frontend on :3000
```

See [README](../README.md) for full local setup.
