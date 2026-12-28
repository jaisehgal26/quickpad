"use client";

import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { toggleColorMode } from "@/lib/color-mode";

/** CSS picks the icon, so it is right before React has loaded. */
export function ModeToggle() {
  return (
    <IconButton label="Light or dark" onClick={toggleColorMode}>
      <Sun className="in-data-[mode=dark]:hidden" aria-hidden />
      <Moon className="hidden in-data-[mode=dark]:block" aria-hidden />
    </IconButton>
  );
}
