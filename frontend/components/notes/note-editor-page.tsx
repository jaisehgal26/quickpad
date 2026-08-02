"use client";

/* eslint-disable react-hooks/set-state-in-effect -- data fetch and collab lifecycle on mount */

import { useEffect, useState, useCallback, useRef } from "react";
import { NotepadShell } from "@/components/layout/notepad-shell";
import { NoteUnavailableView } from "@/components/notes/note-unavailable-view";
import { CollaborativeEditor } from "@/components/editor/collaborative-editor";
import { ShareDialog } from "@/components/notes/share-dialog";
import { PasswordGate } from "@/components/notes/password-gate";
import { NoteSettings } from "@/components/notes/note-settings";
import { DeleteNoteDialog } from "@/components/notes/delete-note-dialog";
import { NotepadHeader } from "@/components/notes/notepad-header";
import { EditorFooter } from "@/components/notes/editor-footer";
import {
  NoteCollaboration,
  type AwarenessUser,
  type ConnectionState,
  type SaveStatus,
} from "@/lib/collaboration";
import {
  getAccessToken,
  clearAccessToken,
  getOrCreateSessionId,
  getDisplayName,
  clearNoteStorage,
} from "@/lib/storage";
import { api, type Note, ApiError } from "@/lib/api";

const COLORS = ["#3b82f6", "#14b8a6", "#8b5cf6", "#f59e0b", "#ef4444", "#06b6d4"];
const UNLOCK_CHECK_MS = 30_000;

export function NoteEditorPage({
  slug,
  readonlyToken,
}: {
  slug: string;
  readonlyToken?: string;
}) {
  const [note, setNote] = useState<Note | null>(null);
  const [collab, setCollab] = useState<NoteCollaboration | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [unavailableReason, setUnavailableReason] = useState<
    "deleted" | "missing" | "expired" | null
  >(null);
  const [canClaimSlug, setCanClaimSlug] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [content, setContent] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [presence, setPresence] = useState<AwarenessUser[]>([]);
  const [connectionState, setConnectionState] = useState<ConnectionState>("connecting");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>({ state: "saved", savedAt: null });
  const collabRef = useRef<NoteCollaboration | null>(null);

  const lockNote = useCallback(() => {
    clearAccessToken(slug);
    collabRef.current?.destroy();
    collabRef.current = null;
    setCollab(null);
    setNote(null);
    setNeedsPassword(true);
    setLoading(false);
  }, [slug]);

  const destroyCollab = useCallback(() => {
    collabRef.current?.destroy();
    collabRef.current = null;
    setCollab(null);
  }, []);

  const showNoteUnavailable = useCallback(
    (reason: "deleted" | "missing" | "expired" = "expired") => {
      clearAccessToken(slug);
      clearNoteStorage(slug);
      destroyCollab();
      setNote(null);
      setCanClaimSlug(false);
      setUnavailableReason(reason);
      setUnavailable(true);
    },
    [destroyCollab, slug],
  );

  const loadNote = useCallback(async () => {
    setLoading(true);
    try {
      const access = getAccessToken(slug);
      const data = await api.getNote(slug, {
        accessToken: access ?? undefined,
        readonlyToken: readonlyToken && !access ? readonlyToken : undefined,
      });
      setNote(data);
      setReadOnly(data.is_read_only || !!readonlyToken);
      setContent(data.content ?? "");
      setSaveStatus({
        state: "saved",
        savedAt: data.updated_at ? new Date(data.updated_at) : null,
      });
      setNeedsPassword(false);
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.status === 401) {
          clearAccessToken(slug);
          setNeedsPassword(true);
        } else if (e.status === 404) {
          setCanClaimSlug(true);
          setUnavailableReason("missing");
          setUnavailable(true);
        } else if (e.status === 410) {
          setCanClaimSlug(false);
          setUnavailableReason("expired");
          setUnavailable(true);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [slug, readonlyToken]);

  useEffect(() => {
    void loadNote();
  }, [loadNote]);

  useEffect(() => {
    if (!note || needsPassword || unavailable) return;

    const sessionId = getOrCreateSessionId();
    const instance = new NoteCollaboration({
      slug,
      sessionId,
      accessToken: getAccessToken(slug),
      readonlyToken: note.is_password_protected ? undefined : readonlyToken,
      onReadOnly: setReadOnly,
      onAwareness: setPresence,
      onStateChange: setConnectionState,
      onSaveStatusChange: setSaveStatus,
      onAuthRequired: lockNote,
      onNoteUnavailable: (reason) => showNoteUnavailable(reason ?? "expired"),
    });
    instance.connect();
    instance.sendAwareness({
      id: instance.connectionId,
      name: getDisplayName(),
      color: COLORS[instance.connectionId.charCodeAt(0) % COLORS.length],
    });
    setCollab(instance);
    collabRef.current = instance;

    return () => {
      instance.destroy();
      collabRef.current = null;
      setCollab(null);
    };
  }, [note, slug, needsPassword, unavailable, readonlyToken, lockNote, showNoteUnavailable]);

  useEffect(() => {
    if (!note?.is_password_protected || needsPassword) return;

    const intervalId = window.setInterval(() => {
      if (!getAccessToken(slug)) {
        lockNote();
      }
    }, UNLOCK_CHECK_MS);

    return () => window.clearInterval(intervalId);
  }, [note, slug, needsPassword, lockNote]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.shiftKey && e.key === "s") {
          e.preventDefault();
          setShareOpen(true);
        } else if (e.key === ",") {
          e.preventDefault();
          setSettingsOpen(true);
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  if (loading) {
    return (
      <NotepadShell>
        <div className="flex flex-1 items-center justify-center">
          <div className="h-8 w-8 animate-pulse rounded-full bg-neutral-200" />
        </div>
      </NotepadShell>
    );
  }

  if (unavailable) {
    return (
      <NotepadShell>
        <NoteUnavailableView
          slug={slug}
          canCreate={canClaimSlug}
          reason={unavailableReason ?? undefined}
          onCreated={async () => {
            setUnavailable(false);
            setUnavailableReason(null);
            setCanClaimSlug(false);
            await loadNote();
          }}
        />
      </NotepadShell>
    );
  }

  if (needsPassword) {
    return (
      <NotepadShell>
        <PasswordGate slug={slug} onUnlocked={() => void loadNote()} />
      </NotepadShell>
    );
  }

  if (!note || !collab) {
    return (
      <NotepadShell>
        <div className="flex flex-1 items-center justify-center">
          <div className="h-8 w-8 animate-pulse rounded-full bg-neutral-200" />
        </div>
      </NotepadShell>
    );
  }

  const toggleReadOnly = async () => {
    if (!note) return;

    try {
      const updated = await api.updatePermissions(
        slug,
        !note.is_read_only,
        getAccessToken(slug) ?? undefined,
      );
      setNote(updated);
      setReadOnly(updated.is_read_only || !!readonlyToken);
    } catch {
      // Keep current state if the toggle fails.
    }
  };

  return (
    <NotepadShell>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <NotepadHeader
        note={note}
        content={content}
        presence={presence}
        connectionState={connectionState}
        saveStatus={saveStatus}
        onSettings={() => setSettingsOpen(true)}
        onShare={() => setShareOpen(true)}
        onDelete={() => setDeleteOpen(true)}
        onToggleReadOnly={() => void toggleReadOnly()}
      />

      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-4 py-2 sm:px-6 sm:py-3">
          <CollaborativeEditor
            collab={collab}
            readOnly={readOnly}
            onChange={setContent}
          />
        </div>
      </div>

      <EditorFooter
        content={content}
        connectionState={connectionState}
        saveStatus={saveStatus}
      />
      </div>

      <ShareDialog note={note} open={shareOpen} onClose={() => setShareOpen(false)} />
      <DeleteNoteDialog
        note={note}
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onDeleted={destroyCollab}
      />
      <NoteSettings
        note={note}
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onPasswordRequired={lockNote}
        onPasswordRemoved={() => void loadNote()}
      />
    </NotepadShell>
  );
}
