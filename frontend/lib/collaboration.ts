"use client";

import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000";

export type ConnectionState = "connecting" | "connected" | "disconnected" | "reconnecting" | "offline";

export interface CollabOptions {
  slug: string;
  sessionId: string;
  managementToken?: string | null;
  accessToken?: string | null;
  readonlyToken?: string | null;
  onStateChange?: (state: ConnectionState) => void;
  onAwareness?: (users: AwarenessUser[]) => void;
  onReadOnly?: (readOnly: boolean) => void;
}

export interface AwarenessUser {
  id: string;
  name: string;
  color: string;
}

export class NoteCollaboration {
  readonly ydoc = new Y.Doc();
  readonly ytext: Y.Text;
  private ws: WebSocket | null = null;
  private persistence: IndexeddbPersistence | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private awarenessUsers = new Map<string, AwarenessUser>();
  private options: CollabOptions;
  private pendingUpdate: Uint8Array | null = null;
  private flushScheduled = false;

  constructor(options: CollabOptions) {
    this.options = options;
    this.ytext = this.ydoc.getText("content");
    if (typeof window !== "undefined") {
      this.persistence = new IndexeddbPersistence(`quickpad-${options.slug}`, this.ydoc);
    }
  }

  connect() {
    this.options.onStateChange?.("connecting");
    const url = `${WS_URL}/ws/notes/${encodeURIComponent(this.options.slug)}`;
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.ws?.send(
        JSON.stringify({
          type: "auth",
          sessionId: this.options.sessionId,
          managementToken: this.options.managementToken,
          accessToken: this.options.accessToken,
          readonlyToken: this.options.readonlyToken,
        }),
      );
    };

    this.ws.onmessage = (event) => {
      if (typeof event.data === "string") {
        const data = JSON.parse(event.data);
        if (data.type === "auth_ok") {
          this.options.onStateChange?.("connected");
          this.options.onReadOnly?.(data.readOnly);
        } else if (data.type === "awareness") {
          this.handleAwareness(data);
        } else if (data.type === "error") {
          console.error(data.message);
        }
      } else if (event.data instanceof ArrayBuffer) {
        const bytes = new Uint8Array(event.data);
        if (bytes[0] === 1) {
          Y.applyUpdate(this.ydoc, bytes.slice(1), "remote");
        } else if (bytes[0] === 2) {
          Y.applyUpdate(this.ydoc, bytes.slice(1), "remote");
        }
      } else if (event.data instanceof Blob) {
        event.data.arrayBuffer().then((buf) => {
          const bytes = new Uint8Array(buf);
          if (bytes[0] === 1 || bytes[0] === 2) {
            Y.applyUpdate(this.ydoc, bytes.slice(1), "remote");
          }
        });
      }
    };

    this.ws.onclose = () => {
      this.options.onStateChange?.("reconnecting");
      this.scheduleReconnect();
    };

    this.ws.onerror = () => {
      this.options.onStateChange?.("offline");
    };
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => this.connect(), 2000);
  }

  sendUpdate(update: Uint8Array) {
    this.pendingUpdate = this.pendingUpdate
      ? Y.mergeUpdates([this.pendingUpdate, update])
      : update;

    if (this.flushScheduled) return;
    this.flushScheduled = true;
    requestAnimationFrame(() => this.flushPendingUpdate());
  }

  private flushPendingUpdate() {
    this.flushScheduled = false;
    if (!this.pendingUpdate || this.ws?.readyState !== WebSocket.OPEN) return;

    const update = this.pendingUpdate;
    this.pendingUpdate = null;
    const payload = new Uint8Array(update.length + 1);
    payload[0] = 2;
    payload.set(update, 1);
    this.ws.send(payload);
  }

  sendAwareness(user: AwarenessUser) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: "awareness", user }));
    }
  }

  private handleAwareness(data: { user: AwarenessUser }) {
    if (data.user) {
      this.awarenessUsers.set(data.user.id, data.user);
      this.options.onAwareness?.(Array.from(this.awarenessUsers.values()));
    }
  }

  destroy() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.flushPendingUpdate();
    this.ws?.close();
    this.persistence?.destroy();
    this.ydoc.destroy();
  }
}
