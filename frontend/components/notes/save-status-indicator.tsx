"use client";

import { Loader2 } from "lucide-react";
import type { SaveStatus } from "@/lib/collaboration";
import { formatLastActionAt, formatLastActionShort } from "@/lib/utils";

export function SaveStatusIndicator({ saveStatus }: { saveStatus: SaveStatus }) {
  const { state, savedAt } = saveStatus;

  if (state === "saving") {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-xs text-neutral-500"
        role="status"
        aria-live="polite"
      >
        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-violet-500" aria-hidden />
        Saving…
      </span>
    );
  }

  if (!savedAt) return null;

  const label = formatLastActionAt(savedAt);
  const shortLabel = formatLastActionShort(savedAt);

  return (
    <span
      className="truncate text-xs text-neutral-400"
      role="status"
      aria-live="polite"
      title={label}
    >
      <span className="md:hidden">{shortLabel}</span>
      <span className="hidden md:inline">{label}</span>
    </span>
  );
}
