"use client";

import { Lock } from "lucide-react";
import { EditorStatusBar } from "@/components/notes/editor-status-bar";
import type { ConnectionState, SaveStatus } from "@/lib/collaboration";
import {
  countChars,
  countWords,
  estimateReadTimeMinutes,
  estimateSpeakingTimeMinutes,
  formatDuration,
} from "@/lib/text-stats";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The foot of the sheet: how long the note is, and on a phone when it was saved. */
export function SheetFooter({
  content,
  readOnly,
  connectionState,
  saveStatus,
}: {
  content: string;
  readOnly: boolean;
  connectionState: ConnectionState;
  saveStatus: SaveStatus;
}) {
  const words = countWords(content);

  return (
    <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-0.5 border-t border-line px-[clamp(1.25rem,6vw,3.5rem)] py-2.5 text-xs text-muted">
      {readOnly && (
        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
          <Lock className="size-3.5" aria-hidden />
          Read only
        </span>
      )}
      <span>{count(words, "word")}</span>
      <span>{count(countChars(content), "character")}</span>
      <span className="max-sm:hidden">
        {formatDuration(estimateReadTimeMinutes(words))} to read,{" "}
        {formatDuration(estimateSpeakingTimeMinutes(words))} to speak
      </span>
      <span className="ml-auto sm:hidden">
        <EditorStatusBar connectionState={connectionState} saveStatus={saveStatus} />
      </span>
    </footer>
  );
}
