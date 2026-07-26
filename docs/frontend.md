# QuickPad Frontend

Next.js App Router UI for collaborative note editing.

**Path:** `frontend/`

**Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, CodeMirror 6, Yjs, Vitest, Playwright

---

## Directory structure

```
frontend/
├── app/                          # Next.js App Router
│   ├── page.tsx                  # Homepage
│   ├── layout.tsx                # Root layout (fonts, SEO, providers)
│   ├── globals.css               # Tailwind + dialog styles
│   ├── [slug]/                   # Dynamic note route
│   │   ├── page.tsx              # Note editor (server → client)
│   │   ├── loading.tsx           # Route loading spinner
│   │   └── not-found.tsx         # 404 fallback
│   ├── manifest.ts               # PWA manifest
│   ├── opengraph-image.tsx       # Dynamic OG image
│   ├── robots.ts                 # robots.txt
│   └── sitemap.ts                # sitemap.xml
├── components/
│   ├── editor/
│   │   └── collaborative-editor.tsx   # CodeMirror + Yjs
│   ├── layout/
│   │   ├── notepad-shell.tsx          # Page chrome wrapper
│   │   └── quickpad-logo.tsx          # Brand logo
│   ├── notes/                         # Feature components (16 files)
│   ├── seo/json-ld.tsx
│   ├── ui/                            # Button, Input, Badge
│   └── providers.tsx                  # Sonner toaster
├── lib/                          # Shared logic
│   ├── api.ts                    # REST client
│   ├── collaboration.ts          # Yjs + WebSocket
│   ├── storage.ts                # Browser storage (tokens, session)
│   ├── validation.ts             # Slug validation
│   ├── note-path.ts              # URL builders, reserved slugs
│   ├── note-export.ts            # Copy/export as .txt
│   ├── seo.ts                    # Metadata, JSON-LD
│   ├── text-stats.ts             # Word/char counts
│   └── utils.ts                  # cn(), date formatters
├── tests/                        # Vitest unit tests
├── playwright/                   # E2E tests
├── public/                       # Static assets (icon.svg, etc.)
├── vercel.json                   # Vercel build config
└── .env.example
```

**Path alias:** `@/*` → project root

---

## Running locally

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
# http://localhost:3000
```

Requires backend running at `http://localhost:8000` (Docker or manual).

### Scripts

| Script | Command | Purpose |
|--------|---------|---------|
| Dev | `npm run dev` | Development server |
| Build | `npm run build` | Production build |
| Lint | `npm run lint` | ESLint |
| Type check | `npm run type-check` | `tsc --noEmit` |
| Unit tests | `npm test` | Vitest |
| E2E tests | `npm run test:e2e` | Playwright (starts backend + frontend) |

---

## Routes

### User-facing

| Route | File | Description |
|-------|------|-------------|
| `/` | `app/page.tsx` | Homepage: hero + `CreateNoteForm` |
| `/:slug` | `app/[slug]/page.tsx` | Note editor via `NoteEditorPage` |
| `/n/:slug` | — | Permanent redirect to `/:slug` (`next.config.ts`) |

### Metadata routes

| Route | File | Description |
|-------|------|-------------|
| `/sitemap.xml` | `app/sitemap.ts` | Indexable routes (currently `/` only) |
| `/robots.txt` | `app/robots.ts` | Allows `/`, disallows `/api/` |
| `/manifest.webmanifest` | `app/manifest.ts` | PWA manifest |
| `/opengraph-image` | `app/opengraph-image.tsx` | 1200×630 OG image |

Note pages use `noIndex: true` — only the homepage is indexed.

---

## NoteEditorPage states

`components/notes/note-editor-page.tsx` is the central orchestrator. One URL, multiple UI states:

| State | Trigger | UI |
|-------|---------|----|
| Loading | Initial fetch | Spinner |
| Password required | API 401 | `PasswordGate` |
| Unavailable (404) | Note missing | `NoteUnavailableView` with "Create this note" |
| Unavailable (410) | Expired/deleted | `NoteUnavailableView` without create |
| Editor | Note loaded + collab ready | Header + editor + footer + modals |
| Waiting for collab | Note loaded, collab connecting | Spinner |

### Keyboard shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + Shift + S` | Open share dialog |
| `Ctrl/Cmd + ,` | Open settings |

---

## Components

### Layout

| Component | Purpose |
|-----------|---------|
| `NotepadShell` | Gray background, centered white card, full viewport |
| `QuickPadLogo` | SVG icon + "QuickPad" wordmark |

### Note editing

| Component | Purpose |
|-----------|---------|
| `NoteEditorPage` | Main controller: fetch, collab lifecycle, state machine |
| `CollaborativeEditor` | CodeMirror 6 bound to Yjs via `y-codemirror.next` |
| `CreateNoteForm` | Homepage: random or custom slug creation with availability check |
| `NoteUnavailableView` | 404/410 handling; create-on-404 for valid slugs |
| `PasswordGate` | Password unlock form |

### Header / toolbar

| Component | Purpose |
|-----------|---------|
| `NotepadHeader` | Logo, status, action icons, share button, mobile menu |
| `NoteActionButtons` | Copy-all and export-as-.txt icons |
| `HeaderOverflowMenu` | Mobile-only dropdown for all header actions |
| `EditorStatusBar` | Connection + save status (desktop header) |
| `ConnectionIndicator` | Dot + label for connection state |
| `SaveStatusIndicator` | "Saving…" or "Last action at…" timestamp |
| `EditorFooter` | Word/char counts, read/speak time; mobile status |

### Dialogs

| Component | Purpose |
|-----------|---------|
| `ShareDialog` | Copy/share note URL |
| `NoteSettings` | Set or remove password |
| `RemovePasswordDialog` | Confirm password to remove protection |
| `DeleteNoteDialog` | Type slug to confirm; deletes and redirects home |

---

## Lib modules

### `lib/api.ts` — REST client

Base URL: `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`)

| Method | Endpoint | Used in UI |
|--------|----------|------------|
| `createNote()` | POST `/api/notes` | Yes |
| `checkAvailability()` | GET `/api/notes/:slug/availability` | Yes |
| `getNote()` | GET `/api/notes/:slug` | Yes |
| `updateNote()` | PATCH `/api/notes/:slug` | No |
| `unlockNote()` | POST `/api/notes/:slug/unlock` | Yes |
| `setPassword()` | PUT `/api/notes/:slug/password` | Yes |
| `removePassword()` | DELETE `/api/notes/:slug/password` | Yes |
| `updatePermissions()` | PUT `/api/notes/:slug/permissions` | Yes |
| `updateExpiration()` | PUT `/api/notes/:slug/expiration` | No |
| `deleteNote()` | DELETE `/api/notes/:slug` | Yes |
| `readonlyLink()` | POST `/api/notes/:slug/readonly-link` | No |

### `lib/collaboration.ts` — Real-time sync

`NoteCollaboration` class:
- Creates `Y.Doc` + `Y.Text("content")`
- IndexedDB persistence per slug (`quickpad-{slug}`)
- WebSocket to `/ws/notes/{slug}` with auth payload
- Binary Yjs updates (prefix `\x01` snapshot, `\x02` update)
- Awareness/presence broadcasting
- Auto-reconnect every 2s (stops on destroy or note unavailable)
- Callbacks: connection state, save status, awareness, read-only, auth required, note unavailable

### `lib/storage.ts` — Browser persistence

| Function | Storage | Purpose |
|----------|---------|---------|
| `saveAccessToken(slug, token)` | sessionStorage | Password unlock token (1h TTL) |
| `getAccessToken(slug)` | sessionStorage | Returns token if not expired |
| `clearAccessToken(slug)` | sessionStorage | Remove token |
| `getOrCreateSessionId()` | localStorage | Stable UUID for collab |
| `getDisplayName()` | localStorage | Random friendly name for presence |

### `lib/validation.ts`

Client-side slug validation: 3–50 chars, lowercase alphanumeric + hyphens, reserved slug check.

### `lib/note-path.ts`

URL builders: `notePath()`, `noteUrl()`, `noteReadonlyPath()`. Reserved slugs list.

### `lib/note-export.ts`

`copyNoteContent()`, `exportNoteAsTxt()`, `noteExportFilename()`.

### `lib/seo.ts`

Site config, `createPageMetadata()`, JSON-LD structured data. Canonical URL from `NEXT_PUBLIC_APP_URL`.

### `lib/text-stats.ts`

Word count, char count, read time (225 wpm), speak time (130 wpm).

---

## State management

No global store. Pattern:

1. **`NoteEditorPage`** — `useState` for note, collab, loading, dialogs, presence, connection, save status
2. **`NoteCollaboration`** — class instance outside React; callbacks update React state
3. **Browser storage** — tokens and session ID
4. **Child components** — own ephemeral UI state (form inputs, menu open)

REST calls are imperative (`api.*`) — no React Query cache.

---

## Environment variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | REST API |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:8000` | WebSocket |
| `NEXT_PUBLIC_APP_URL` | `https://quickpad.jaisehgal.com` | Canonical URL, share links, SEO |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | — | Google Search Console |

Production: use `wss://` for WebSocket URL.

---

## Testing

### Unit (Vitest)

| File | Tests |
|------|-------|
| `tests/note-path.test.ts` | URL builders |
| `tests/validation.test.ts` | Slug validation |
| `tests/note-export.test.ts` | Export filename sanitization |

### E2E (Playwright)

Auto-starts backend + frontend. Tests homepage load, note creation, mobile layout.

---

## Deployment

Hosted on Vercel. Root directory: `frontend`. Config: `vercel.json`.

See [deployment.md](./deployment.md) and [services.md](./services.md).

---

## Related docs

- [api.md](./api.md) — REST and WebSocket reference
- [architecture.md](./architecture.md) — system overview
- [backend.md](./backend.md) — API server details
