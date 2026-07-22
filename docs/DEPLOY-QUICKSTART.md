# QuickPad — Deploy Quickstart

Production stack: **Vercel** (frontend) + **Render** (API) + **Neon** (Postgres) + **Upstash** (Redis)

Domain: **https://quickpad.jaisehgal.com**

---

## ✅ Already done

- **Neon project `quickpad`** — all tables created:
  - `notes`, `note_versions`, `yjs_updates`, `note_access_sessions`, `burn_events`, `alembic_version`
- **`frontend/vercel.json`** — Vercel build config ready

---

## Step 1 — Push to GitHub

```bash
git add .
git commit -m "Add QuickPad app and production deployment config"
git push origin main
```

Repo: https://github.com/jaisehgal26/quickpad

---

## Step 2 — Upstash (Redis) — ~3 min

1. Go to [console.upstash.com](https://console.upstash.com) → **Create Database**
2. Name it `quickpad`
3. Copy the **TLS** URL (`rediss://...`)

---

## Step 3 — Render (Backend API) — ~10 min

1. [dashboard.render.com](https://dashboard.render.com) → **New → Blueprint**
2. Connect repo `jaisehgal26/quickpad`
3. Fill in secrets when prompted:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Neon **pooled** connection string (see Step 4) |
| `REDIS_URL` | Upstash `rediss://` URL |
| `JWT_SECRET` | Run: `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `MANAGEMENT_TOKEN_PEPPER` | Run again for a second secret |

`CORS_ORIGINS` and `FRONTEND_URL` default to `https://quickpad.jaisehgal.com` in `render.yaml`.

4. After deploy, note your API URL: `https://quickpad-api.onrender.com`

**Test:** `https://quickpad-api.onrender.com/api/health` → `{"status":"ok"}`

---

## Step 4 — Neon connection string

1. [console.neon.tech](https://console.neon.tech) → project **quickpad**
2. **Connection Details** → enable **Pooled connection**
3. Copy connection string — append `?sslmode=require` if missing

Use this as `DATABASE_URL` on Render.

> Tables are already created. Render runs `alembic upgrade head` on each deploy (no-op if up to date).

---

## Step 5 — Vercel (Frontend) — ~10 min

1. [vercel.com/new](https://vercel.com/new) → Import `jaisehgal26/quickpad`
2. **Root Directory:** `frontend`
3. Framework: **Next.js** (auto-detected from `frontend/vercel.json`)
4. Add environment variables:

```env
NEXT_PUBLIC_API_URL=https://quickpad-api.onrender.com
NEXT_PUBLIC_WS_URL=wss://quickpad-api.onrender.com
NEXT_PUBLIC_APP_URL=https://quickpad.jaisehgal.com
```

Replace `quickpad-api.onrender.com` with your actual Render URL.

5. **Deploy**

### Custom domain

1. Vercel → **Settings → Domains** → Add `quickpad.jaisehgal.com`
2. DNS (at `jaisehgal.com` provider):
   - **CNAME** `quickpad` → `cname.vercel-dns.com`
3. Wait for SSL (~2–5 min)

---

## Step 6 — Verify

- [ ] `https://quickpad.jaisehgal.com` loads
- [ ] Create a note → URL is `https://quickpad.jaisehgal.com/your-slug`
- [ ] API health check passes
- [ ] Share link copies correctly
- [ ] `/privacy`, `/terms`, `/about`, `/contact` work

---

## Env file references

- Frontend: `docs/vercel-env.example`
- Backend: `docs/render-env.example`
- Full guide: `docs/deployment.md`
