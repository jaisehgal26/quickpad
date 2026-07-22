"use client";

import { cn } from "@/lib/utils";

export type ViewMode = "raw" | "markdown" | "code";

const modes: { id: ViewMode; label: string }[] = [
  { id: "raw", label: "Raw" },
  { id: "markdown", label: "Markdown" },
  { id: "code", label: "Code" },
];

export function ViewModeTabs({
  mode,
  onChange,
}: {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}) {
  return (
    <div className="flex items-center gap-3 text-xs text-neutral-500">
      {modes.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={cn(
            "transition-colors hover:text-neutral-800",
            mode === item.id && "font-medium text-neutral-800 underline underline-offset-4",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
