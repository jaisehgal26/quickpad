"use client";

import {
  countChars,
  countWords,
  estimateReadTimeMinutes,
  estimateSpeakingTimeMinutes,
  formatDuration,
} from "@/lib/text-stats";
import type { ConnectionState, SaveStatus } from "@/lib/collaboration";
import { EditorStatusBar } from "@/components/notes/editor-status-bar";

export function EditorFooter({
  content,
  connectionState,
  saveStatus,
}: {
  content: string;
  connectionState?: ConnectionState;
  saveStatus?: SaveStatus;
}) {
  const words = countWords(content);
  const chars = countChars(content);
  const readTime = formatDuration(estimateReadTimeMinutes(words));
  const speakTime = formatDuration(estimateSpeakingTimeMinutes(words));
  const showMobileStatus =
    connectionState !== undefined && saveStatus !== undefined;

  return (
    <footer className="shrink-0 border-t border-neutral-100 px-3 py-1.5 sm:px-5 sm:py-2">
      {showMobileStatus && (
        <div className="mb-1 flex justify-center sm:hidden">
          <EditorStatusBar connectionState={connectionState} saveStatus={saveStatus} />
        </div>
      )}
      <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center text-[11px] text-neutral-400 sm:text-xs">
        <span>{words} words</span>
        <span className="text-neutral-300" aria-hidden>
          ·
        </span>
        <span>{chars} chars</span>
        <span className="text-neutral-300" aria-hidden>
          ·
        </span>
        <span>{readTime} read</span>
        <span className="hidden text-neutral-300 sm:inline" aria-hidden>
          ·
        </span>
        <span className="hidden sm:inline">{speakTime} speak</span>
      </p>
    </footer>
  );
}
