# Impact Analysis — QuickPad

> **Status:** approved  
> **Author:** impact-analyst  
> **Date:** 2026-07-22  
> **Input:** `01-requirements.md`, `02-scope.md`

## Summary

Greenfield build. Primary risks: Yjs/WebSocket complexity, burn-after-reading races, token security, Redis dependency. No existing code to break.

## Affected areas

| Area | Path(s) | Change type | Risk |
|------|---------|-------------|------|
| Backend API | `backend/app/` | new | med |
| WebSocket | `backend/app/websocket/` | new | high |
| Frontend | `frontend/` | new | med |
| Database | `backend/alembic/` | new | med |
| Infra | `docker-compose.yml` | new | low |
| Docs | `docs/`, `README.md` | modify | low |

## Breaking changes

- None (greenfield). Replaces `apps/api` + `apps/web` references in docs with `frontend/` + `backend/`.

## Data / schema impact

- New tables: `notes`, `note_versions`, `yjs_updates`, `note_access_sessions`, `burn_events`
- UUID PKs, unique slug constraint, indexes on slug, note_id, sequence_number

## API contract changes

- New REST API under `/api/` and WebSocket `/ws/notes/{slug}`

## Security considerations

- Hash management tokens (SHA-256 + pepper); never log raw tokens
- Argon2 password hashing; generic errors for protected notes
- Rate limit password attempts, note creation, slug checks via Redis
- Validate WebSocket auth on connect and before writes
- Sanitize Markdown output; reject oversized payloads

## Performance considerations

- Yjs compaction to prevent unbounded `yjs_updates` growth
- Redis pub/sub for multi-instance WebSocket fan-out
- Debounce title/metadata saves

## Regression checklist

- [ ] Note creation (random + custom slug conflict)
- [ ] WebSocket sync across two clients
- [ ] Read-only write rejection
- [ ] Password unlock and rate limit
- [ ] Burn atomicity under concurrent access
- [ ] Expiration returns 410
- [ ] Version restore creates new version

## Mitigation plan

| Risk | Mitigation |
|------|------------|
| Yjs sync bugs | Custom protocol doc; integration tests with two WS clients |
| Burn race | `SELECT FOR UPDATE`; pytest concurrent test |
| Redis down | Required in compose; health checks; fail fast on startup |
| Token leak | Hash-only storage; short-lived JWTs |

## Go / no-go

**Approved to implement:** yes  
**Conditions:** Follow phase order; complete Phase 2 before Phase 3.

## Handoff to implementer

**Read before coding:** `01-requirements.md`, `02-scope.md`, this file
