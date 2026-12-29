"use client";

import { useEffect, useState } from "react";
import { LoadingSheet } from "@/components/layout/desk";
import { MessagePage } from "@/components/layout/message-page";
import { NoteEditorPage } from "@/components/notes/note-editor-page";
import { Button } from "@/components/ui/button";
import type { Note } from "@/lib/api";
import { notePath } from "@/lib/note-path";
import { offlineNote, offlineNotes } from "@/lib/offline-notes";

type Found = { note: Note | null; others: Note[] };

/** Opens the note at this address if this device has it, and otherwise lists the ones it has. */
export function OfflinePage() {
  const [found, setFound] = useState<Found | null>(null);

  useEffect(() => {
    const slug = decodeURIComponent(window.location.pathname.slice(1));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows the address
    setFound({ note: offlineNote(slug), others: offlineNotes() });
  }, []);

  const waiting = found !== null && !found.note;
  useEffect(() => {
    if (!waiting) return;
    const reload = () => window.location.reload();
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, [waiting]);

  if (!found) return <LoadingSheet />;
  if (found.note) return <NoteEditorPage slug={found.note.slug} />;

  return (
    <MessagePage
      binding="No connection"
      title="You’re offline"
      description={
        found.others.length > 0
          ? "These notes are on this device. Keep writing, and they catch up when you’re back."
          : "Notes you open on this device will be here the next time you lose your connection."
      }
    >
      {found.others.length > 0 && (
        <ul className="list max-h-60 overflow-y-auto">
          {found.others.map((note) => (
            <li key={note.id}>
              {/* A full page load, so the service worker can answer it. */}
              <a href={notePath(note.slug)} className="min-w-0 flex-1 truncate font-medium">
                {note.slug}
              </a>
            </li>
          ))}
        </ul>
      )}
      <div>
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </div>
    </MessagePage>
  );
}
