"use client";

import { Wifi, WifiOff, Loader2, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ConnectionState } from "@/lib/collaboration";

export function ConnectionStatus({
  state,
  readOnly,
}: {
  state: ConnectionState;
  readOnly?: boolean;
}) {
  const config = {
    connected: { icon: Wifi, label: "Saved", variant: "default" as const },
    connecting: { icon: Loader2, label: "Saving…", variant: "default" as const },
    reconnecting: { icon: Loader2, label: "Reconnecting…", variant: "warning" as const },
    disconnected: { icon: WifiOff, label: "Offline", variant: "warning" as const },
    offline: { icon: WifiOff, label: "Offline", variant: "warning" as const },
  }[state];

  const Icon = config.icon;
  const spinning = state === "connecting" || state === "reconnecting";

  return (
    <div className="flex items-center gap-2 text-xs text-neutral-500" role="status" aria-live="polite">
      {readOnly && (
        <Badge variant="warning">
          <Lock className="mr-1 h-3 w-3" aria-hidden />
          Read only
        </Badge>
      )}
      <Badge variant={config.variant}>
        <Icon className={`mr-1 h-3 w-3 ${spinning ? "animate-spin" : ""}`} aria-hidden />
        {config.label}
      </Badge>
    </div>
  );
}
