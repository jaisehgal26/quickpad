"use client";

import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { hasUnsent, markUnsent, textDatabase } from "@/lib/offline-notes";

const PRESENCE_HEARTBEAT_MS = 10_000;
const PRESENCE_TTL_MS = 30_000;
// The first byte of a binary message says what the rest is.
const FRAME_SNAPSHOT = 1;
const FRAME_UPDATE = 2;
const FRAME_AWARENESS = 3;
const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000";

export type ConnectionState = "connecting" | "connected" | "disconnected" | "reconnecting" | "offline";

export type SaveState = "saving" | "saved" | "offline" | "reconnecting";

export interface SaveStatus {
  state: SaveState;
  savedAt: Date | null;
}

export interface CollabOptions {
  /** Editor connections use the slug. Read-only viewers use `viewToken` and never know it. */
  slug?: string;
  viewToken?: string;
  /** Lets text written offline be sent after the page was closed and opened again. */
  noteId?: string;
  sessionId: string;
  connectionId?: string;
  accessToken?: string | null;
  readonlyToken?: string | null;
  onStateChange?: (state: ConnectionState) => void;
  onSaveStatusChange?: (status: SaveStatus) => void;
  onAwareness?: (users: AwarenessUser[]) => void;
  onReadOnly?: (readOnly: boolean) => void;
  onAuthRequired?: () => void;
  onNoteUnavailable?: (reason?: "deleted") => void;
}

export interface AwarenessUser {
  id: string;
  name: string;
  color: string;
}

export class NoteCollaboration {
  readonly ydoc = new Y.Doc();
  readonly ytext: Y.Text;
  readonly connectionId: string;
  private ws: WebSocket | null = null;
  private persistence: IndexeddbPersistence | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private awarenessUsers = new Map<string, AwarenessUser & { seenAt: number }>();
  private localUser: AwarenessUser | null = null;
  private presenceTimer: ReturnType<typeof setInterval> | null = null;
  private options: CollabOptions;
  private pendingUpdate: Uint8Array | null = null;
  private flushScheduled = false;
  private lastSavedAt: Date | null = null;
  private shouldReconnect = true;
  private reconnectAttempts = 0;
  // Updates sent but not yet acknowledged by the server as committed to the database.
  private unacked: Uint8Array[] = [];
  // An earlier page left text on this device that the server never confirmed.
  private leftover = false;

  constructor(options: CollabOptions) {
    this.options = options;
    this.connectionId = options.connectionId ?? crypto.randomUUID();
    this.ytext = this.ydoc.getText("content");
    if (typeof window !== "undefined" && options.slug) {
      this.persistence = new IndexeddbPersistence(textDatabase(options.slug), this.ydoc);
      this.leftover = !!options.noteId && hasUnsent(options.noteId);
      window.addEventListener("online", this.reconnectNow);
    }
  }

  connect() {
    if (!this.shouldReconnect) return;
    this.reconnectTimer = null;

    this.options.onStateChange?.("connecting");
    const url = this.options.viewToken
      ? `${WS_URL}/ws/view/${encodeURIComponent(this.options.viewToken)}`
      : `${WS_URL}/ws/notes/${encodeURIComponent(this.options.slug ?? "")}`;
    this.ws = new WebSocket(url);
    this.ws.binaryType = "arraybuffer";

    this.ws.onopen = () => {
      this.ws?.send(
        JSON.stringify({
          type: "auth",
          sessionId: this.options.sessionId,
          connectionId: this.connectionId,
          accessToken: this.options.accessToken,
          readonlyToken: this.options.readonlyToken,
        }),
      );
    };

    this.ws.onmessage = (event) => {
      if (typeof event.data === "string") {
        const data = JSON.parse(event.data);
        if (data.type === "auth_ok") {
          this.reconnectAttempts = 0;
          this.options.onStateChange?.("connected");
          this.options.onReadOnly?.(data.readOnly);
          if (data.readOnly) this.unacked = [];
          else if (this.leftover) void this.sendLeftover();
          this.resendUnacked();
          this.flushPendingUpdate();
          this.startPresence();
          if (!this.pendingUpdate && this.unacked.length === 0) {
            this.notifySaveStatus("saved", new Date());
          }
        } else if (data.type === "ack") {
          this.unacked.shift();
          if (!this.pendingUpdate && this.unacked.length === 0) {
            if (this.options.noteId && !this.leftover) markUnsent(this.options.noteId, false);
            this.notifySaveStatus("saved", new Date());
          }
        } else if (data.type === "note_deleted") {
          this.stopReconnecting();
          this.options.onNoteUnavailable?.("deleted");
        } else if (data.type === "error") {
          if (data.message === "Authentication required") {
            this.stopReconnecting();
            this.options.onAuthRequired?.();
            return;
          }
          if (data.message === "Save failed") {
            // The server closes the socket after this; unacked updates are resent on reconnect.
            this.notifySaveStatus("offline");
            return;
          }
          if (data.message === "Note not available") {
            this.stopReconnecting();
            this.options.onNoteUnavailable?.();
            return;
          }
          console.error(data.message);
        }
      } else {
        const bytes = new Uint8Array(event.data as ArrayBuffer);
        if (bytes[0] === FRAME_SNAPSHOT || bytes[0] === FRAME_UPDATE) {
          Y.applyUpdate(this.ydoc, bytes.slice(1), "remote");
        } else if (bytes[0] === FRAME_AWARENESS) {
          this.handleAwareness(JSON.parse(new TextDecoder().decode(bytes.subarray(1))));
        }
      }
    };

    this.ws.onclose = () => {
      this.stopPresence();
      if (!this.shouldReconnect) return;
      this.options.onStateChange?.("reconnecting");
      this.notifySaveStatus("reconnecting");
      this.scheduleReconnect();
    };

    this.ws.onerror = () => {
      this.options.onStateChange?.("offline");
      this.notifySaveStatus("offline");
    };
  }

  private notifySaveStatus(state: SaveState, savedAt?: Date) {
    if (savedAt) {
      this.lastSavedAt = savedAt;
    }
    this.options.onSaveStatusChange?.({
      state,
      savedAt: this.lastSavedAt,
    });
  }

  private scheduleReconnect() {
    if (!this.shouldReconnect) return;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    // Exponential backoff with jitter: ~1s, 2s, 4s ... capped at 30s.
    const base = Math.min(30_000, 1000 * 2 ** this.reconnectAttempts);
    const delay = base / 2 + Math.random() * (base / 2);
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => this.connect(), delay);
  }

  /** The device is back online, so do not wait for the next try. */
  private reconnectNow = () => {
    if (!this.reconnectTimer) return;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.reconnectAttempts = 0;
    this.connect();
  };

  /** Sends the whole text once. The server already having parts of it is fine. */
  private async sendLeftover() {
    await this.persistence?.whenSynced;
    if (!this.shouldReconnect || !this.leftover) return;
    this.leftover = false;
    this.sendUpdate(Y.encodeStateAsUpdate(this.ydoc));
  }

  private stopReconnecting() {
    this.shouldReconnect = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }

  /** Adds text without an editor, for example the first page of a new note. */
  write(text: string) {
    this.ytext.insert(0, text);
    this.sendUpdate(Y.encodeStateAsUpdate(this.ydoc));
  }

  sendUpdate(update: Uint8Array) {
    if (this.options.noteId) markUnsent(this.options.noteId, true);
    this.pendingUpdate = this.pendingUpdate
      ? Y.mergeUpdates([this.pendingUpdate, update])
      : update;

    this.notifySaveStatus("saving");

    if (this.flushScheduled) return;
    this.flushScheduled = true;
    requestAnimationFrame(() => this.flushPendingUpdate());
  }

  private flushPendingUpdate() {
    this.flushScheduled = false;
    if (!this.pendingUpdate) return;

    if (this.ws?.readyState !== WebSocket.OPEN) {
      this.notifySaveStatus("offline");
      return;
    }

    const update = this.pendingUpdate;
    this.pendingUpdate = null;
    this.sendFrame(update);
    this.unacked.push(update);
    // Stays "saving" until the server acknowledges that the update is committed.
    this.notifySaveStatus("saving");
  }

  private sendFrame(update: Uint8Array) {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    const payload = new Uint8Array(update.length + 1);
    payload[0] = FRAME_UPDATE;
    payload.set(update, 1);
    this.ws.send(payload);
  }

  // After a reconnect, anything sent but never acknowledged may not have been stored.
  // Yjs updates are idempotent, so resending them as one merged update is safe.
  private resendUnacked() {
    if (this.unacked.length === 0) return;
    const merged = Y.mergeUpdates(this.unacked);
    this.unacked = [merged];
    this.sendFrame(merged);
  }

  sendAwareness(user: AwarenessUser) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: "awareness", user }));
    }
  }

  /** Who we are to other editors. Announced on every (re)connect and then as a heartbeat. */
  setLocalUser(user: AwarenessUser) {
    this.localUser = user;
    this.sendAwareness(user);
  }

  private startPresence() {
    this.stopPresence();
    if (this.localUser) this.sendAwareness(this.localUser);
    // Heartbeat so peers can tell we are still here; entries we stop hearing about expire.
    this.presenceTimer = setInterval(() => {
      if (this.localUser) this.sendAwareness(this.localUser);
      this.pruneAwareness();
    }, PRESENCE_HEARTBEAT_MS);
  }

  private stopPresence() {
    if (this.presenceTimer) {
      clearInterval(this.presenceTimer);
      this.presenceTimer = null;
    }
    if (this.awarenessUsers.size > 0) {
      this.awarenessUsers.clear();
      this.options.onAwareness?.([]);
    }
  }

  private pruneAwareness() {
    const cutoff = Date.now() - PRESENCE_TTL_MS;
    let changed = false;
    for (const [id, u] of this.awarenessUsers) {
      if (u.seenAt < cutoff) {
        this.awarenessUsers.delete(id);
        changed = true;
      }
    }
    if (changed) this.emitAwareness();
  }

  private emitAwareness() {
    this.options.onAwareness?.(
      Array.from(this.awarenessUsers.values()).map((u) => ({
        id: u.id,
        name: u.name,
        color: u.color,
      })),
    );
  }

  private handleAwareness(data: { user: AwarenessUser }) {
    const user = data.user;
    if (!user || user.id === this.connectionId) return;
    const isNew = !this.awarenessUsers.has(user.id);
    this.awarenessUsers.set(user.id, { ...user, seenAt: Date.now() });
    this.emitAwareness();
    // Someone just appeared: tell them we exist without waiting for the next heartbeat.
    if (isNew && this.localUser) this.sendAwareness(this.localUser);
  }

  destroy() {
    window.removeEventListener("online", this.reconnectNow);
    this.stopPresence();
    this.stopReconnecting();
    this.flushPendingUpdate();
    this.persistence?.destroy();
    this.ydoc.destroy();
  }
}
