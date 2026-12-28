"use client";

import type { ConnectionState } from "@/lib/collaboration";
import { cn } from "@/lib/utils";

const LABELS: Record<Exclude<ConnectionState, "connected">, string> = {
  connecting: "Connecting…",
  reconnecting: "Reconnecting…",
  disconnected: "Disconnected",
  offline: "Offline",
};

export function ConnectionIndicator({ state }: { state: ConnectionState }) {
  if (state === "connected") return null;

  const isWarning = state === "reconnecting" || state === "offline";
  const isTrying = state === "connecting" || state === "reconnecting";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 text-xs",
        isWarning ? "text-warning-text" : "text-muted",
      )}
      role="status"
      aria-live="polite"
    >
      <span className={cn("status xs", isWarning && "warning", isTrying && "pulse")} aria-hidden />
      {LABELS[state]}
    </span>
  );
}
