# Scope Analysis — QuickPad

> **Status:** approved  
> **Author:** scope-analyst  
> **Date:** 2026-07-22  
> **Input:** `01-requirements.md`

## Summary

Build QuickPad from scratch: a privacy-focused collaborative notes app with Next.js frontend, FastAPI backend, PostgreSQL, Redis, Yjs real-time sync, capability-based access, lifecycle features, offline recovery, and full test coverage.

## In scope

- `frontend/` Next.js App Router, TypeScript, Tailwind, shadcn/ui, CodeMirror 6, Yjs
- `backend/` FastAPI, SQLAlchemy 2, Alembic, WebSockets, y-py
- `docker-compose.yml` with PostgreSQL, Redis, backend, frontend
- All pages, API routes, security, tests per requirements

## Out of scope

- Third-party auth platforms
- User accounts
- Admin dashboard

## Acceptance criteria

- [ ] AC-1: Users create notes without accounts (random + custom slugs)
- [ ] AC-2: Multiple users edit simultaneously via Yjs without overwrites
- [ ] AC-3: Collaborator presence visible
- [ ] AC-4: Autosave and offline recovery work
- [ ] AC-5: Password-protected notes don't leak content
- [ ] AC-6: Read-only enforced by backend and WebSocket
- [ ] AC-7: Notes expire and burn-after-reading works atomically
- [ ] AC-8: Version history view and restore
- [ ] AC-9: Markdown preview sanitized
- [ ] AC-10: Responsive desktop/mobile, keyboard accessible
- [ ] AC-11: Docker Compose, migrations, pytest, Vitest, Playwright pass

## Task breakdown

| # | Task | Layer | Estimate |
|---|------|-------|----------|
| 1 | Scaffold backend, frontend, docker-compose, env, tooling | infra | L |
| 2 | DB models, Alembic migration, note CRUD API | api | L |
| 3 | Homepage + basic editor page | web | M |
| 4 | Yjs WebSocket + Redis pub/sub + CodeMirror collab | api, web | L |
| 5 | Presence, connection status, autosave | web | M |
| 6 | Management tokens, password, read-only, rate limits | api, web | L |
| 7 | Expiration, burn-after-reading, deletion, cleanup | api | L |
| 8 | Markdown preview, version history, share, settings | web | L |
| 9 | Offline IndexedDB, reconnect merge | web | M |
| 10 | pytest, Vitest, Playwright, README, polish | infra | L |

## Technical approach

- Capability tokens (management hash, JWT access, read-only token)
- Yjs binary updates in PostgreSQL; Redis pub/sub for cross-instance broadcast
- Burn via `SELECT FOR UPDATE` on first non-creator content access
- Version snapshots every 5 min if changed; max 50 retained

## Dependencies

- Requires: PostgreSQL, Redis, Node 20+, Python 3.11+
- Blocks: None (greenfield)

## Handoff to impact-analyst

**Ready for impact analysis:** yes  
**Unresolved questions:** None
