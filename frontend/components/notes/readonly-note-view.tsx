"use client";

/* eslint-disable react-hooks/set-state-in-effect -- data fetch and collab lifecycle on mount */

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { Desk, DeskHeader, Sheet } from "@/components/layout/desk";
import { MessagePage } from "@/components/layout/message-page";
import { ModeToggle } from "@/components/layout/mode-toggle";
import { buttonClass } from "@/components/ui/button";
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
      <MessagePage
        binding="Read-only link"
        title="This link is no longer available"
        description="The note was deleted or expired, or the owner created a new read-only link."
      >
        <Link href="/" className={buttonClass({ className: "justify-self-start" })}>
          Start a new note
        </Link>
      </MessagePage>
    );
  }

  const title = !note || note.title === "Untitled" ? "Shared note" : note.title;

  return (
    <Desk>
      <DeskHeader>
        <h1 className="min-w-0 truncate font-medium sm:ml-3">{title}</h1>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <span className="badge neutral sm">
            <Eye className="size-3.5" aria-hidden />
            Read only
            {connection === "connected" ? " · live" : ""}
          </span>
          <ModeToggle />
        </div>
      </DeskHeader>
      <Sheet>
        {collab && <CollaborativeEditor collab={collab} readOnly />}
        <div className="pane" aria-hidden />
      </Sheet>
    </Desk>
  );
}
