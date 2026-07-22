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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-labelledby="share-title">
      <div className="w-full max-w-md rounded-lg border border-neutral-200 bg-white p-6 shadow-lg">
        <h2 id="share-title" className="mb-4 text-lg font-medium">
          Share note
        </h2>
        <div className="mb-4 flex gap-2">
          <input
            readOnly
            value={url}
            className="flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm"
            aria-label="Note URL"
          />
          <Button variant="outline" size="icon" onClick={copy} aria-label="Copy link">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
        <div className="flex gap-2">
          <Button onClick={nativeShare} className="flex-1">
            <Share2 className="h-4 w-4" />
            Share
          </Button>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
        {note.is_password_protected && (
          <p className="mt-3 text-xs text-neutral-500">This note is password protected.</p>
        )}
        {note.expires_at && (
          <p className="mt-1 text-xs text-neutral-500">
            Expires: {new Date(note.expires_at).toLocaleString()}
          </p>
        )}
        {note.burn_after_reading && (
          <p className="mt-1 text-xs text-amber-600">Burn after reading is enabled.</p>
        )}
        {readonlyUrl && (
          <p className="mt-2 text-xs text-neutral-500 break-all">Read-only: {readonlyUrl}</p>
        )}
      </div>
    </div>
  );
}
