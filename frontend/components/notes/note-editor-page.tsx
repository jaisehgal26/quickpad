"use client";

/* eslint-disable react-hooks/set-state-in-effect -- data fetch and collab lifecycle on mount */

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { NotepadShell } from "@/components/layout/notepad-shell";
import { CollaborativeEditor } from "@/components/editor/collaborative-editor";
import { MarkdownPreview } from "@/components/editor/markdown-preview";
import { ShareDialog } from "@/components/notes/share-dialog";
import { PasswordGate } from "@/components/notes/password-gate";
import { VersionHistory } from "@/components/notes/version-history";
import { NoteSettings } from "@/components/notes/note-settings";
import { NotepadHeader } from "@/components/notes/notepad-header";
import { EditorFooter } from "@/components/notes/editor-footer";
import { ViewModeTabs, type ViewMode } from "@/components/notes/view-mode-tabs";
import {
  NoteCollaboration,
  type AwarenessUser,
} from "@/lib/collaboration";
import {
  getManagementToken,
  getAccessToken,
  getOrCreateSessionId,
  getDisplayName,
} from "@/lib/storage";
import { api, type Note, ApiError } from "@/lib/api";

const COLORS = ["#3b82f6", "#14b8a6", "#8b5cf6", "#f59e0b", "#ef4444", "#06b6d4"];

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
  const [readOnly, setReadOnly] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("raw");
  const [content, setContent] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [presence, setPresence] = useState<AwarenessUser[]>([]);

  const loadNote = useCallback(async () => {
    try {
      const mgmt = getManagementToken(slug);
      const access = getAccessToken(slug);
      const data = await api.getNote(slug, {
        managementToken: mgmt ?? undefined,
        accessToken: access ?? undefined,
      });
      setNote(data);
      setReadOnly(data.is_read_only || !!readonlyToken);
      setContent(data.content ?? "");
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.status === 401) setNeedsPassword(true);
        else if (e.status === 404 || e.status === 410) setUnavailable(true);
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
      managementToken: getManagementToken(slug),
      accessToken: getAccessToken(slug),
      readonlyToken,
      onReadOnly: setReadOnly,
      onAwareness: setPresence,
    });
    instance.connect();
    instance.sendAwareness({
      id: sessionId,
      name: getDisplayName(),
      color: COLORS[sessionId.charCodeAt(0) % COLORS.length],
    });
    setCollab(instance);

    return () => {
      instance.destroy();
      setCollab(null);
    };
  }, [note, slug, needsPassword, unavailable, readonlyToken]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.shiftKey && e.key === "s") {
          e.preventDefault();
          setShareOpen(true);
        } else if (e.key === "h") {
          e.preventDefault();
          setHistoryOpen(true);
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
      <NotepadShell showSiteFooter={false}>
        <div className="flex flex-1 items-center justify-center py-24">
          <div className="h-8 w-8 animate-pulse rounded-full bg-neutral-200" />
        </div>
      </NotepadShell>
    );
  }

  if (unavailable) {
    return (
      <NotepadShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
          <h1 className="text-xl font-medium">Note unavailable</h1>
          <p className="text-neutral-500">
            This note may have expired, been deleted, or does not exist.
          </p>
          <Link href="/" className="text-sm text-violet-600 hover:underline">
            Back to home
          </Link>
        </div>
      </NotepadShell>
    );
  }

  if (needsPassword) {
    return (
      <NotepadShell>
        <PasswordGate slug={slug} />
      </NotepadShell>
    );
  }

  if (!note || !collab) {
    return (
      <NotepadShell showSiteFooter={false}>
        <div className="flex flex-1 items-center justify-center py-24">
          <div className="h-8 w-8 animate-pulse rounded-full bg-neutral-200" />
        </div>
      </NotepadShell>
    );
  }

  const showEditor = viewMode === "raw" || viewMode === "code";

  return (
    <NotepadShell>
      <NotepadHeader
        note={note}
        presence={presence}
        onHistory={() => setHistoryOpen(true)}
        onSettings={() => setSettingsOpen(true)}
        onShare={() => setShareOpen(true)}
      />

      <div className="relative flex flex-1 flex-col">
        <div className="flex-1 px-4 py-2">
          {showEditor ? (
            <CollaborativeEditor
              collab={collab}
              readOnly={readOnly}
              onChange={setContent}
              mono={viewMode === "code"}
            />
          ) : (
            <div className="min-h-[50vh]">
              <MarkdownPreview content={content} />
            </div>
          )}
        </div>

        <div className="flex justify-end px-4 pb-3">
          <ViewModeTabs mode={viewMode} onChange={setViewMode} />
        </div>
      </div>

      <EditorFooter note={note} content={content} />

      <ShareDialog note={note} open={shareOpen} onClose={() => setShareOpen(false)} />
      <VersionHistory slug={slug} open={historyOpen} onClose={() => setHistoryOpen(false)} />
      <NoteSettings note={note} open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </NotepadShell>
  );
}
