"use client";

import type { SaveStatus } from "@/lib/collaboration";
import { formatLastActionAt, formatLastActionShort } from "@/lib/utils";

export function SaveStatusIndicator({ saveStatus }: { saveStatus: SaveStatus }) {
  const { state, savedAt } = saveStatus;

  if (state === "saving") {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-xs text-muted"
        role="status"
        aria-live="polite"
      >
        <span className="loading xs text-primary-text" aria-hidden />
        Saving…
      </span>
    );
  }

  if (!savedAt) return null;

  return (
    <span
      className="truncate text-xs text-muted"
      role="status"
      aria-live="polite"
      title={formatLastActionAt(savedAt)}
    >
      {formatLastActionShort(savedAt)}
    </span>
  );
}
