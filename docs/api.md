# QuickPad API Reference

REST API and WebSocket protocol for QuickPad.

**Base URL (local):** `http://localhost:8000`  
**Base URL (production):** `https://quickpad-api.onrender.com`

---

## Authentication

QuickPad uses capability-based access — no user accounts.

| Mechanism | Header / Param | When required |
|-----------|----------------|---------------|
| **Open note** | None | Default — anyone with slug has full access |
| **Password unlock** | `Authorization: Bearer <JWT>` | After `POST /unlock` on password-protected notes |
| **Read-only link** | `?readonly_token=<token>` | View-only access via share link |

JWT payload:
```json
{
  "sub": "<note-uuid>",
  "permission": "read_write",
  "exp": "<datetime>",
  "type": "note_access"
}
```

---

## REST endpoints

### Health

#### `GET /api/health`

No auth required.

**Response 200:**
```json
{ "status": "ok", "app": "QuickPad" }
```

---

### Notes

#### `POST /api/notes`

Create a new note.

**Rate limit:** 20 requests / 60 seconds

**Request body:**
```json
{
  "custom_slug": "my-note",   // optional — random slug if omitted
  "title": "Untitled"          // optional, default "Untitled"
}
```

**Response 201:**
```json
{
  "note": {
    "id": "uuid",
    "slug": "my-note",
    "title": "Untitled",
    "is_read_only": false,
    "is_password_protected": false,
    "expires_at": null,
    "created_at": "2026-07-22T...",
    "updated_at": "2026-07-22T...",
    "content": null
  },
  "url": "https://quickpad.jaisehgal.com/my-note"
}
```

**Errors:** `409` slug taken, `422` invalid slug, `429` rate limited

---

#### `GET /api/notes/{slug}/availability`

Check if a custom slug is available.

**Rate limit:** 30 requests / 60 seconds per slug

**Response 200:**
```json
{
  "slug": "my-note",
  "available": true,
  "reason": null,
  "message": null
}
```

`reason` when unavailable: `"reserved"`, `"taken"`, or `"invalid"`

---

#### `GET /api/notes/{slug}`

Get note metadata and content.

**Auth:** Optional JWT (required for password-protected notes). Optional `?readonly_token=`.

**Response 200:**
```json
{
  "id": "uuid",
  "slug": "my-note",
  "title": "My Note",
  "is_read_only": false,
  "is_password_protected": false,
  "expires_at": null,
  "created_at": "2026-07-22T...",
  "updated_at": "2026-07-22T...",
  "content": "Hello world"
}
```

**Errors:** `401` password required, `404` not found, `410` expired

---

#### `PATCH /api/notes/{slug}`

Update note title.

**Auth:** Write access required

**Request body:**
```json
{ "title": "New Title" }
```

**Response 200:** Updated `NoteResponse`

---

#### `DELETE /api/notes/{slug}`

Soft-delete a note.

**Auth:** Write access required

**Response:** `204 No Content`

---

#### `POST /api/notes/{slug}/unlock`

Unlock a password-protected note.

**Rate limit:** 5 attempts / 15 minutes per slug

**Request body:**
```json
{ "password": "secret" }
```

**Response 200:**
```json
{
  "access_token": "eyJ...",
  "permission": "read_write",
  "expires_at": "2026-07-22T..."
}
```

**Errors:** `400` not password-protected, `401` wrong password, `404` not found, `429` too many attempts

---

#### `PUT /api/notes/{slug}/password`

Set a password (only if none exists).

**Auth:** Write access required

**Request body:**
```json
{ "password": "secret" }
```

**Response:** `204 No Content`

**Errors:** `400` already has password

---

#### `DELETE /api/notes/{slug}/password`

Remove password protection.

**Auth:** Current password in body (no JWT required)

**Request body:**
```json
{ "password": "secret" }
```

**Response:** `204 No Content`

---

#### `PUT /api/notes/{slug}/permissions`

Toggle read-only mode.

**Auth:** Write access required

**Request body:**
```json
{ "is_read_only": true }
```

**Response 200:** Updated `NoteResponse`

---

#### `PUT /api/notes/{slug}/expiration`

Set or clear expiration.

**Auth:** Write access required

**Request body:**
```json
{ "expires_at": "2026-08-01T00:00:00Z" }
```

Pass `null` to clear expiration.

**Response 200:** Updated `NoteResponse`

---

#### `POST /api/notes/{slug}/readonly-link`

Generate a read-only share link.

**Auth:** Write access required

**Response 200:**
```json
{
  "url": "https://quickpad.jaisehgal.com/my-note?view=readonly&token=abc123",
  "token": "abc123"
}
```

---

## Access resolution

Applied via FastAPI dependencies on protected routes:

1. Note exists and `deleted_at` is null → else **404**
2. Note not expired (`expires_at` in future or null) → else **410**
3. If `is_password_protected`: valid JWT required → else **401**
4. If `readonly_token` matches `readonly_token_hash` → read-only context
5. Otherwise → read-write context

**Write access** requires `read_write` permission AND note not globally read-only → else **403**

---

## WebSocket protocol

**Endpoint:** `WS /ws/notes/{slug}`

### Connection flow

```
Client                          Server
  |                               |
  |--- WS connect --------------->|
  |                               |
  |--- JSON auth message -------->|  Validate note + access
  |    {                          |
  |      "type": "auth",          |
  |      "sessionId": "...",      |
  |      "accessToken": "...",    |  (optional JWT)
  |      "readonlyToken": "..."   |  (optional)
  |    }                          |
  |                               |
  |<-- binary snapshot -----------|  \x01 + Yjs state
  |<-- binary updates ------------|  \x02 + pending updates (if any)
  |<-- JSON auth_ok -------------|  { type, permission, readOnly }
  |                               |
  |<======== message loop =======>|
```

### Auth message (first message, text JSON)

```json
{
  "type": "auth",
  "sessionId": "<client-session-id>",
  "accessToken": "<optional-jwt>",
  "readonlyToken": "<optional-readonly-token>"
}
```

### Server responses

**auth_ok (JSON):**
```json
{
  "type": "auth_ok",
  "permission": "read_write",
  "readOnly": false
}
```

**error (JSON):**
```json
{
  "type": "error",
  "message": "Authentication required"
}
```

Error messages: `"Authentication required"`, `"Note not available"`

### Client → Server (after auth)

| Format | Prefix | Content | Server action |
|--------|--------|---------|---------------|
| Binary | `\x02` | Yjs update bytes | Broadcast + Redis + async persist |
| Text JSON | — | `{ "type": "awareness", "user": {...} }` | Broadcast awareness |

### Binary prefix reference

| Prefix | Direction | Meaning |
|--------|-----------|---------|
| `\x01` | Server → Client | Snapshot / initial sync |
| `\x02` | Both | Yjs document update |
| `\x03` | Both | Awareness (cursor/presence JSON) |

### Write permission

```python
can_write = not (note.is_read_only or access.is_read_only_context or not access.can_write)
```

Read-only clients receive error JSON if they attempt to send updates.

### Reconnection

Frontend auto-reconnects every 2 seconds on disconnect. Stops on:
- Intentional destroy (page leave, note delete)
- `"Note not available"` error
- `"Authentication required"` error

---

## Error responses

All REST errors return JSON:

```json
{ "detail": "Error message" }
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request (e.g. note already has password) |
| 401 | Authentication required or wrong password |
| 403 | Write access denied (read-only context) |
| 404 | Note not found or soft-deleted |
| 409 | Slug conflict |
| 410 | Note expired or unavailable |
| 422 | Validation error (invalid slug) |
| 429 | Rate limited |

---

## Rate limits

| Endpoint | Key pattern | Limit | Window |
|----------|-------------|-------|--------|
| `POST /api/notes` | `rl:create:{key}` | 20 | 60s |
| `GET /api/notes/{slug}/availability` | `rl:slug:{slug}` | 30 | 60s |
| `POST /api/notes/{slug}/unlock` | `rl:pwd:{slug}` | 5 | 900s |

---

## Related docs

- [backend.md](./backend.md) — service layer details
- [frontend.md](./frontend.md) — client API usage
- [database.md](./database.md) — data model
- [architecture.md](./architecture.md) — system overview
