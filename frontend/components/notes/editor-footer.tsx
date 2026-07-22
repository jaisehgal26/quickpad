"use client";

import { useState } from "react";
import { Link2, Share2, Check } from "lucide-react";
import { countChars, countWords } from "@/lib/text-stats";
import { type Note } from "@/lib/api";
import { notePath, noteUrl } from "@/lib/note-path";

export function EditorFooter({
  note,
  content,
}: {
  note: Note;
  content: string;
}) {
  const [copied, setCopied] = useState<"editable" | "share" | null>(null);

  const url =
    typeof window !== "undefined"
      ? noteUrl(note.slug, window.location.origin)
      : notePath(note.slug);

  const copyLink = async (type: "editable" | "share") => {
    await navigator.clipboard.writeText(url);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const shareLink = async () => {
    if (navigator.share) {
      await navigator.share({ title: note.title || "QuickPad note", url });
      return;
    }
    await copyLink("share");
  };

  const words = countWords(content);
  const chars = countChars(content);

  return (
    <footer className="border-t border-neutral-100 px-4 py-4">
      <div className="mb-3 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => copyLink("editable")}
          className="inline-flex items-center gap-2 rounded border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-50"
        >
          {copied === "editable" ? (
            <Check className="h-4 w-4 text-green-600" />
          ) : (
            <Link2 className="h-4 w-4" />
          )}
          Editable Link
        </button>
        <button
          type="button"
          onClick={shareLink}
          className="inline-flex items-center gap-2 rounded border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-700 hover:bg-neutral-50"
        >
          {copied === "share" ? (
            <Check className="h-4 w-4 text-green-600" />
          ) : (
            <Share2 className="h-4 w-4" />
          )}
          Share Link
        </button>
      </div>
      <p className="text-center text-sm text-neutral-500">
        Words: {words} | Chars: {chars}
      </p>
    </footer>
  );
}
