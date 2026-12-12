"use client";

/* eslint-disable react-hooks/set-state-in-effect -- data fetch and collab lifecycle on mount */

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { NotepadShell } from "@/components/layout/notepad-shell";
import { CollaborativeEditor } from "@/components/editor/collaborative-editor";
import { api, type ReadonlyNote } from "@/lib/api";
import { NoteCollaboration, type ConnectionState } from "@/lib/collaboration";

/** Live, read-only view of a note. Reached by token only; the note's slug (edit key) is never sent here. */
export function ReadonlyNoteView({ token }: { token: string }) {
  const [note, setNote] = useState<ReadonlyNote | null>(null);
  const [collab, setCollab] = useState<NoteCollaboration | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");
  const [connection, setConnection] = useState<ConnectionState>("connecting");

  useEffect(() => {
    let cancelled = false;
    api
      .getReadonlyNote(token)
      .then((data) => {
        if (cancelled) return;
        setNote(data);
        setState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setState("unavailable");
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (state !== "ready") return;
    const instance = new NoteCollaboration({
      viewToken: token,
      sessionId: crypto.randomUUID(),
      onStateChange: setConnection,
      onNoteUnavailable: () => setState("unavailable"),
    });
    instance.connect();
    setCollab(instance);
    return () => {
      instance.destroy();
      setCollab(null);
    };
  }, [state, token]);

  if (state === "unavailable") {
    return (
      <NotepadShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <h1 className="text-lg font-medium">This link is no longer available</h1>
          <p className="max-w-sm text-sm text-neutral-500">
            The note was deleted or expired, or the owner created a new read-only link.
          </p>
          <Link href="/" className="text-sm text-violet-700 underline">
            Go to QuickPad
          </Link>
        </div>
      </NotepadShell>
    );
  }

  return (
    <NotepadShell>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-4 py-2 sm:px-6">
          <h1 className="truncate text-base font-medium">{note?.title ?? "Loading…"}</h1>
          <span className="inline-flex shrink-0 items-center gap-1 rounded border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs text-neutral-600">
            <Eye className="h-3.5 w-3.5" aria-hidden />
            Read only
            {connection === "connected" ? " · live" : ""}
          </span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-4 py-2 sm:px-6 sm:py-3">
          {collab ? <CollaborativeEditor collab={collab} readOnly /> : null}
        </div>
      </div>
    </NotepadShell>
  );
}
