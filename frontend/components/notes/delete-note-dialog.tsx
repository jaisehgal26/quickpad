"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/error-text";
import { Input } from "@/components/ui/input";
import { Modal, ModalActions } from "@/components/ui/modal";
import { api, type Note } from "@/lib/api";
import { tearInTwo } from "@/lib/tear";
import { clearNoteStorage, getAccessToken } from "@/lib/storage";

interface DeleteNoteProps {
  note: Note;
  onClose: () => void;
  /** True from the moment the note is being deleted, false if that failed. */
  onDeleting: (deleting: boolean) => void;
  onDeleted: () => void;
}

export function DeleteNoteDialog({ open, ...props }: DeleteNoteProps & { open: boolean }) {
  return (
    <Modal
      open={open}
      onClose={props.onClose}
      title="Delete note permanently?"
      description="This cannot be undone. All note content will be removed."
    >
      <DeleteNoteForm {...props} />
    </Modal>
  );
}

function DeleteNoteForm({ note, onClose, onDeleting, onDeleted }: DeleteNoteProps) {
  const router = useRouter();
  const [confirmSlug, setConfirmSlug] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMatch = confirmSlug.trim().toLowerCase() === note.slug.toLowerCase();

  const deleteNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMatch) return;

    setDeleting(true);
    onDeleting(true);
    setError(null);

    try {
      await api.deleteNote(note.slug, getAccessToken(note.slug) ?? undefined);
      clearNoteStorage(note.slug);
      onClose();
      tearInTwo(document.querySelector<HTMLElement>("[data-sheet]"));
      onDeleted();
      router.push("/");
    } catch {
      setError("Could not delete this note. Check your permissions and try again.");
      setDeleting(false);
      onDeleting(false);
    }
  };

  return (
    <form onSubmit={deleteNote} className="grid gap-3">
      <label className="text-sm" htmlFor="delete-confirm-slug">
        Type <span className="font-mono font-medium break-all">{note.slug}</span> to confirm deletion
      </label>
      <Input
        id="delete-confirm-slug"
        value={confirmSlug}
        onChange={(e) => setConfirmSlug(e.target.value)}
        placeholder={note.slug}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={confirmSlug.length > 0 && !isMatch ? true : undefined}
        className="font-mono"
        data-autofocus
      />
      <ErrorText>{error}</ErrorText>
      <ModalActions>
        <Button onClick={onClose} disabled={deleting}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" disabled={!isMatch} loading={deleting}>
          Delete note
        </Button>
      </ModalActions>
    </form>
  );
}
