"use client";

import { useEffect } from "react";
import { MonitorDown } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { startPwa, useInstall } from "@/lib/pwa";

export function Pwa() {
  useEffect(startPwa, []);
  return null;
}

export function InstallButton() {
  const install = useInstall();
  if (!install) return null;
  return (
    <IconButton label="Install QuickPad" onClick={install}>
      <MonitorDown aria-hidden />
    </IconButton>
  );
}
