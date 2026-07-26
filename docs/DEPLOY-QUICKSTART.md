# QuickPad — Deploy Quickstart

Production: **https://quickpad.jaisehgal.com**

Stack: **Vercel** (frontend) + **Render** (API) + **Neon** (Postgres) + **Upstash** (Redis)

Full guide: [deployment.md](./deployment.md) | Service details: [services.md](./services.md)

---

## Step 1 — Push to GitHub

```bash
git push origin main
```

Repo: https://github.com/jaisehgal26/quickpad

---

## Step 2 — Upstash (Redis)

1. [console.upstash.com](https://console.upstash.com) → Create Database → name `quickpad`
2. Copy the **TLS** URL (`rediss://...`)

---

## Step 3 — Neon (Postgres)

1. [console.neon.tech](https://console.neon.tech) → project **quickpad**
2. Connection Details → **Pooled connection**
3. Copy URL — append `?sslmode=require` if missing

**Tables (created by migrations):** `notes`, `yjs_updates`, `note_access_sessions`, `alembic_version`

---

## Step 4 — Render (Backend)

1. [dashboard.render.com](https://dashboard.render.com) → **New → Blueprint**
2. Connect repo `jaisehgal26/quickpad`
3. Fill in secrets:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Neon pooled URL |
| `REDIS_URL` | Upstash `rediss://` URL |
| `JWT_SECRET` | `python -c "import secrets; print(secrets.token_urlsafe(48))"` |

`CORS_ORIGINS` and `FRONTEND_URL` default to `https://quickpad.jaisehgal.com`.

4. Note API URL: `https://quickpad-api.onrender.com`
5. Test: `https://quickpad-api.onrender.com/api/health` → `{"status":"ok"}`

Migrations run automatically on each deploy.

---

## Step 5 — Vercel (Frontend)

1. [vercel.com/new](https://vercel.com/new) → Import `jaisehgal26/quickpad`
2. **Root Directory:** `frontend`
3. Environment variables:

```env
NEXT_PUBLIC_API_URL=https://quickpad-api.onrender.com
NEXT_PUBLIC_WS_URL=wss://quickpad-api.onrender.com
NEXT_PUBLIC_APP_URL=https://quickpad.jaisehgal.com
```

4. **Custom domain:** Settings → Domains → `quickpad.jaisehgal.com`
5. DNS: CNAME `quickpad` → `cname.vercel-dns.com`

---

## Step 6 — Verify

- [ ] `https://quickpad.jaisehgal.com` loads
- [ ] Create a note → `https://quickpad.jaisehgal.com/your-slug`
- [ ] API health check passes
- [ ] Share link copies with correct domain
- [ ] Two-tab collaboration works

---

## Env file references

- Frontend: `docs/vercel-env.example`
- Backend: `docs/render-env.example`
