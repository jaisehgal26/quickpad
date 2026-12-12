"use client";

import { useState } from "react";
import { Copy, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, type Note } from "@/lib/api";
import { getAccessToken } from "@/lib/storage";
import { notePath, noteUrl } from "@/lib/note-path";

export function ShareDialog({
  note,
  open,
  onClose,
}: {
  note: Note;
  open: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [readonlyUrl, setReadonlyUrl] = useState<string | null>(null);
  const [readonlyCopied, setReadonlyCopied] = useState(false);
  const [readonlyBusy, setReadonlyBusy] = useState(false);
  const [readonlyError, setReadonlyError] = useState<string | null>(null);
  if (!open) return null;

  const url = typeof window !== "undefined"
    ? noteUrl(note.slug, window.location.origin)
    : notePath(note.slug);

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const createReadonlyLink = async () => {
    setReadonlyBusy(true);
    setReadonlyError(null);
    try {
      const link = await api.readonlyLink(note.slug, getAccessToken(note.slug) ?? undefined);
      setReadonlyUrl(link.url);
    } catch {
      setReadonlyError("Could not create a read-only link. Try again.");
    } finally {
      setReadonlyBusy(false);
    }
  };

  const copyReadonly = async () => {
    if (!readonlyUrl) return;
    await navigator.clipboard.writeText(readonlyUrl);
    setReadonlyCopied(true);
    setTimeout(() => setReadonlyCopied(false), 2000);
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
        <div className="mt-4 border-t border-neutral-200 pt-3">
          <p className="mb-2 text-sm font-medium">Read-only link</p>
          <p className="mb-2 text-xs text-neutral-500">
            People with this link can watch the note live but cannot edit it, and it does not reveal
            the note&apos;s edit address. Creating a new link turns the previous one off.
          </p>
          {readonlyUrl ? (
            <div className="flex min-w-0 gap-2">
              <input
                readOnly
                value={readonlyUrl}
                className="min-w-0 flex-1 truncate rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm"
                aria-label="Read-only note URL"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={copyReadonly}
                aria-label="Copy read-only link"
                className="shrink-0"
              >
                {readonlyCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          ) : (
            <Button variant="outline" onClick={createReadonlyLink} disabled={readonlyBusy}>
              {readonlyBusy ? "Creating…" : "Create read-only link"}
            </Button>
          )}
          {readonlyError && <p className="mt-2 text-xs text-red-600">{readonlyError}</p>}
        </div>
      </div>
    </div>
  );
}
