# Requirements — QuickPad

> **Status:** approved  
> **Author:** requirements-agent  
> **Date:** 2026-07-22

## Problem statement

Users need a fast, private way to write and collaborate on notes without creating accounts. QuickPad provides instant note creation via shareable URLs, real-time collaboration, privacy controls, and lifecycle management (expiration, burn-after-reading).

## User stories

- As a visitor, I want to create a note instantly so that I can start writing without signing up.
- As a creator, I want a unique or custom URL so that I can share my note easily.
- As a collaborator, I want real-time editing so that multiple people can write together.
- As a privacy-conscious user, I want password protection and read-only links so that I control access.
- As a user, I want autosave and offline recovery so that I never lose my work.
- As a creator, I want version history so that I can restore previous content.
- As a creator, I want expiration and burn-after-reading so that sensitive notes don't persist forever.

## Functional requirements

1. Homepage with create note (random or custom slug), recent local notes, privacy messaging.
2. Note editor at `/n/[slug]` with title, CodeMirror 6, collaboration, presence, settings, share, history, preview.
3. Password gate for protected notes; no content leak before unlock.
4. Unavailable pages for missing/expired/burned notes (generic messages).
5. Real-time Yjs collaboration via WebSockets with Redis pub/sub for multi-instance.
6. Autosave via Yjs; debounced title/metadata saves.
7. Offline editing with IndexedDB (`y-indexeddb`) and reconnect merge.
8. Capability-based access: management token, password JWT, read-only token.
9. Read-only mode enforced on backend and WebSocket.
10. Expiration options (1h, 24h, 7d, 30d, custom, never).
11. Burn-after-reading: first non-creator content access triggers atomic burn.
12. Markdown preview with sanitized rendering.
13. Version history (auto-snapshots, max 50, restore creates new version).
14. REST API per spec; cleanup worker for expired/burned data.

## Non-functional requirements

- Performance: Sub-second note creation; efficient Yjs compaction; 1 MB max note size.
- Security: Argon2 passwords, hashed tokens, rate limiting, CORS, XSS-safe Markdown, no stack traces to clients.
- Accessibility: WCAG practical standards, keyboard navigation, screen reader labels, reduced motion.

## Out of scope

- User accounts, OAuth, Firebase/Supabase/Clerk/Auth0.
- Social media share buttons, dashboards, glassmorphism UI.
- Multi-note workspaces or folders.

## Assumptions

- Monorepo uses `frontend/` and `backend/` directories.
- Redis required for multi-instance WebSocket pub/sub.
- PostgreSQL for persistence; Docker Compose for local dev.

## Open questions

| # | Question | Answer | Blocker? |
|---|----------|--------|----------|
| 1 | Redis in v1? | Yes, for multi-instance WS | No |
| 2 | Folder layout? | `frontend/` + `backend/` per spec | No |

## Success criteria

- [ ] Create notes without accounts (random + custom URLs)
- [ ] Real-time multi-user editing with Yjs
- [ ] Autosave and offline recovery
- [ ] Password protection without content leak
- [ ] Read-only enforced by backend
- [ ] Expiration and burn-after-reading work atomically
- [ ] Version history view/restore
- [ ] Markdown preview sanitized
- [ ] Desktop and mobile responsive
- [ ] Docker Compose, migrations, tests pass

## Handoff to scope-analyst

**Ready for scope analysis:** yes  
**Notes:** Full spec provided; 8 implementation phases defined.
