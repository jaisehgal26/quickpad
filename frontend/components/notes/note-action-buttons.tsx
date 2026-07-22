"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { copyNoteContent, exportNoteAsTxt } from "@/lib/note-export";

const iconButtonClass =
  "flex h-9 w-9 items-center justify-center rounded text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800";

export function NoteActionButtons({
  content,
  filename,
}: {
  content: string;
  filename: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await copyNoteContent(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleCopy()}
        className={`${iconButtonClass} ${copied ? "text-teal-600" : ""}`}
        aria-label={copied ? "Copied" : "Copy all"}
        title={copied ? "Copied!" : "Copy all"}
      >
        {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      </button>
      <button
        type="button"
        onClick={() => exportNoteAsTxt(content, filename)}
        className={iconButtonClass}
        aria-label="Export as .txt"
        title="Export as .txt"
      >
        <Download className="h-4 w-4" aria-hidden />
      </button>
    </>
  );
}
