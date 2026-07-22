"use client";

import { useState } from "react";
import { Copy, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Note } from "@/lib/api";
import { notePath, noteUrl } from "@/lib/note-path";

export function ShareDialog({
  note,
  open,
  onClose,
  readonlyUrl,
}: {
  note: Note;
  open: boolean;
  onClose: () => void;
  readonlyUrl?: string;
}) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const url = typeof window !== "undefined"
    ? noteUrl(note.slug, window.location.origin)
    : notePath(note.slug);

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const nativeShare = async () => {
    if (navigator.share) {
      await navigator.share({ title: note.title, url });
    } else {
      await copy();
    }
  };

  return (
    <div
      className="dialog-overlay"
      role="dialog"
      aria-labelledby="share-title"
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="dialog-panel" onClick={(e) => e.stopPropagation()}>
        <h2 id="share-title" className="mb-4 text-lg font-medium">
          Share note
        </h2>
        <div className="mb-4 flex min-w-0 gap-2">
          <input
            readOnly
            value={url}
            className="min-w-0 flex-1 truncate rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm"
            aria-label="Note URL"
          />
          <Button variant="outline" size="icon" onClick={copy} aria-label="Copy link" className="shrink-0">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
        <div className="dialog-actions">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
            Close
          </Button>
          <Button onClick={nativeShare} className="w-full sm:flex-1">
            <Share2 className="h-4 w-4" />
            Share
          </Button>
        </div>
        {note.is_password_protected && (
          <p className="mt-3 text-xs text-neutral-500">This note is password protected.</p>
        )}
        {note.expires_at && (
          <p className="mt-3 text-xs text-neutral-500">
            Expires: {new Date(note.expires_at).toLocaleString()}
          </p>
        )}
        {readonlyUrl && (
          <p className="mt-2 break-all text-xs text-neutral-500">Read-only: {readonlyUrl}</p>
        )}
      </div>
    </div>
  );
}
