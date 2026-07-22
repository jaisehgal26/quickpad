"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, type Note } from "@/lib/api";
import { clearNoteStorage, getAccessToken } from "@/lib/storage";

export function DeleteNoteDialog({
  note,
  open,
  onClose,
  onDeleted,
}: {
  note: Note;
  open: boolean;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const router = useRouter();
  const [confirmSlug, setConfirmSlug] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const noteSlug = note.slug;
  const isMatch = confirmSlug.trim().toLowerCase() === noteSlug.toLowerCase();

  useEffect(() => {
    if (!open) {
      setConfirmSlug("");
      setDeleting(false);
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const deleteNote = async () => {
    const accessToken = getAccessToken(note.slug) ?? undefined;
    if (!isMatch) return;

    setDeleting(true);
    setError(null);

    try {
      await api.deleteNote(note.slug, accessToken);
      clearNoteStorage(note.slug);
      onDeleted?.();
      onClose();
      router.push("/");
    } catch {
      setError("Could not delete this note. Check your permissions and try again.");
      setDeleting(false);
    }
  };

  return (
    <div
      className="dialog-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-note-title"
      onClick={onClose}
    >
      <div className="dialog-panel" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" aria-hidden />
          </div>
          <div>
            <h2 id="delete-note-title" className="text-lg font-medium text-neutral-900">
              Delete note permanently?
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              This cannot be undone. All note content will be removed.
            </p>
          </div>
        </div>

        <div className="mb-4 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Note slug
          </p>
          <p className="mt-1 break-all font-mono text-sm text-neutral-800">{noteSlug}</p>
        </div>

        <label className="mb-4 block text-sm text-neutral-600" htmlFor="delete-confirm-slug">
          Type <span className="font-mono">{noteSlug}</span> to confirm deletion
        </label>
        <Input
          id="delete-confirm-slug"
          value={confirmSlug}
          onChange={(e) => setConfirmSlug(e.target.value)}
          placeholder={noteSlug}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={confirmSlug.length > 0 && !isMatch}
          className="mb-4 font-mono text-sm"
        />

        {error && (
          <p className="mb-4 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <div className="dialog-actions">
          <Button variant="ghost" onClick={onClose} disabled={deleting} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={deleteNote}
            disabled={!isMatch || deleting}
            className="w-full sm:w-auto"
          >
            {deleting ? "Deleting…" : "Delete note"}
          </Button>
        </div>
      </div>
    </div>
  );
}
