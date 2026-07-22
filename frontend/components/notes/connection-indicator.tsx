"use client";

import type { ConnectionState } from "@/lib/collaboration";

const connectionConfig: Record<
  Exclude<ConnectionState, "connected">,
  { dotClass: string; label: string }
> = {
  connecting: {
    dotClass: "bg-neutral-400 animate-pulse",
    label: "Connecting…",
  },
  reconnecting: {
    dotClass: "bg-amber-400 animate-pulse",
    label: "Reconnecting…",
  },
  disconnected: {
    dotClass: "bg-neutral-400",
    label: "Disconnected",
  },
  offline: {
    dotClass: "bg-amber-400",
    label: "Offline",
  },
};

export function ConnectionIndicator({ state }: { state: ConnectionState }) {
  if (state === "connected") return null;

  const config = connectionConfig[state];
  const isWarning = state === "reconnecting" || state === "offline";

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 text-xs ${
        isWarning ? "text-amber-600/90" : "text-neutral-400"
      }`}
      role="status"
      aria-live="polite"
      title={config.label}
    >
      <span
        className={`h-1 w-1 shrink-0 rounded-full ${config.dotClass}`}
        aria-hidden
      />
      <span className="hidden sm:inline">{config.label}</span>
    </span>
  );
}
