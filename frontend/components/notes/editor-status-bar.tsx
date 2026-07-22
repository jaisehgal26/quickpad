"use client";

import type { ConnectionState, SaveStatus } from "@/lib/collaboration";
import { ConnectionIndicator } from "@/components/notes/connection-indicator";
import { SaveStatusIndicator } from "@/components/notes/save-status-indicator";

export function EditorStatusBar({
  connectionState,
  saveStatus,
}: {
  connectionState: ConnectionState;
  saveStatus: SaveStatus;
}) {
  const showSave = saveStatus.state === "saving" || saveStatus.savedAt;
  const showConnection = connectionState !== "connected";

  if (!showConnection && !showSave) return null;

  return (
    <div className="flex min-w-0 items-center gap-2">
      {showConnection && <ConnectionIndicator state={connectionState} />}
      {showConnection && showSave && (
        <span className="shrink-0 text-neutral-300" aria-hidden>
          ·
        </span>
      )}
      {showSave && (
        <div className="min-w-0 truncate">
          <SaveStatusIndicator saveStatus={saveStatus} />
        </div>
      )}
    </div>
  );
}
