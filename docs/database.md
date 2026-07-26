# QuickPad Database Schema

PostgreSQL 16. Managed by SQLAlchemy 2 models and Alembic migrations.

**Current migration head:** `003_remove_burn_and_owner`

---

## Entity relationship diagram

```
┌─────────────────────┐
│       notes         │
│─────────────────────│
│ id (PK, UUID)       │
│ slug (unique)       │
│ title               │
│ content_snapshot    │◄── Yjs compacted state
│ is_read_only        │
│ is_password_protected│
│ password_hash       │
│ readonly_token_hash │
│ expires_at          │
│ yjs_sequence        │
│ created_at          │
│ updated_at          │
│ last_accessed_at    │
│ deleted_at          │◄── soft delete
└─────────┬───────────┘
          │ 1
          │
          │ *
┌─────────┴───────────┐       ┌─────────────────────────┐
│    yjs_updates      │       │  note_access_sessions   │
│─────────────────────│       │─────────────────────────│
│ id (PK, UUID)       │       │ id (PK, UUID)           │
│ note_id (FK)        │       │ note_id (FK)            │
│ update_data         │       │ session_token_hash      │
│ sequence_number     │       │ permission              │
│ created_at          │       │ expires_at              │
└─────────────────────┘       │ created_at              │
                                │ last_seen_at            │
                                └─────────────────────────┘

┌─────────────────────┐
│  alembic_version    │
│─────────────────────│
│ version_num         │  ← tracks migration head
└─────────────────────┘
```

---

## Tables

### `notes`

Primary entity. One row per note.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| `id` | `UUID` | NO | `uuid4()` | Primary key |
| `slug` | `VARCHAR(50)` | NO | — | URL identifier; unique, indexed |
| `title` | `VARCHAR(200)` | NO | `'Untitled'` | Display title |
| `content_snapshot` | `BYTEA` | YES | — | Compacted Yjs document bytes |
| `is_read_only` | `BOOLEAN` | NO | `false` | Global read-only flag |
| `is_password_protected` | `BOOLEAN` | NO | `false` | Whether password is required |
| `password_hash` | `VARCHAR(255)` | YES | — | Argon2 password hash |
| `readonly_token_hash` | `VARCHAR(64)` | YES | — | SHA-256 hash of readonly share token |
| `expires_at` | `TIMESTAMPTZ` | YES | — | Optional expiration time |
| `yjs_sequence` | `BIGINT` | NO | `0` | Monotonic counter for Yjs updates |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | NO | `now()` | Last metadata update |
| `last_accessed_at` | `TIMESTAMPTZ` | YES | — | Updated on each access |
| `deleted_at` | `TIMESTAMPTZ` | YES | — | Soft delete timestamp |

**Indexes:** `ix_notes_slug` (unique on `slug`)

**Model:** `backend/app/db/models/note.py` → `Note`

---

### `yjs_updates`

Incremental Yjs document updates before compaction.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| `id` | `UUID` | NO | `uuid4()` | Primary key |
| `note_id` | `UUID` | NO | — | FK → `notes.id` ON DELETE CASCADE |
| `update_data` | `BYTEA` | NO | — | Raw Yjs update bytes |
| `sequence_number` | `BIGINT` | NO | — | Ordering within note |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | Insert time |

**Indexes:** `ix_yjs_updates_note_seq` on `(note_id, sequence_number)`

**Model:** `backend/app/db/models/note.py` → `YjsUpdate`

**Compaction:** When pending update count ≥ `YJS_COMPACTION_THRESHOLD` (default 100), `CollaborationService` merges all updates into `content_snapshot` and deletes pending rows.

---

### `note_access_sessions`

Session tracking table. **Currently not written by application code** — access uses stateless JWT instead. Retained for schema compatibility; cleaned up by the cleanup worker.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| `id` | `UUID` | NO | `uuid4()` | Primary key |
| `note_id` | `UUID` | NO | — | FK → `notes.id` ON DELETE CASCADE |
| `session_token_hash` | `VARCHAR(64)` | NO | — | Hashed session token |
| `permission` | `VARCHAR(20)` | NO | `'read_write'` | Permission level |
| `expires_at` | `TIMESTAMPTZ` | NO | — | Session expiry |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | Creation time |
| `last_seen_at` | `TIMESTAMPTZ` | YES | — | Last activity |

**Model:** `backend/app/db/models/note.py` → `NoteAccessSession`

---

### `alembic_version`

Alembic migration tracking. Single row with `version_num`.

---

## Migrations

| Revision | File | Description |
|----------|------|-------------|
| `001` | `001_initial.py` | Initial schema (included since-removed features: versioning, burn-after-reading, management tokens) |
| `002` | `002_remove_versioning.py` | Drops `note_versions` table and `notes.version`, `notes.last_version_snapshot_at` |
| `003` | `003_remove_burn_and_owner.py` | Drops `burn_events`, `notes.burn_after_reading`, `notes.burn_status`, `notes.management_token_hash`, `burn_status` enum |

### Running migrations

```bash
# Local
cd backend && alembic upgrade head

# Production (automatic on Render deploy via scripts/start.sh)
alembic upgrade head
```

### Adding a new migration

```bash
cd backend
alembic revision -m "describe change"
# Edit the generated file in alembic/versions/
alembic upgrade head
```

**Required:** Update this document when adding tables, columns, or changing relationships.

---

## Soft delete behavior

- `DELETE /api/notes/{slug}` sets `deleted_at = now()`
- Soft-deleted notes return **404** on REST and WebSocket
- Slug remains in DB (unique constraint still applies) — cannot recreate with same slug until hard-deleted
- Cleanup worker soft-deletes expired notes (`expires_at <= now()`)

---

## Content storage

Note body text is **not** stored as plain text. It lives in:

1. `content_snapshot` — compacted Yjs binary state
2. `yjs_updates` — incremental updates since last compaction

REST `GET /api/notes/{slug}` decodes `content_snapshot` as UTF-8 for the `content` field. Real-time editing uses Yjs over WebSocket.

---

## Related docs

- [backend.md](./backend.md) — services that read/write these tables
- [architecture.md](./architecture.md) — data flow overview
- [api.md](./api.md) — endpoints that touch the database
