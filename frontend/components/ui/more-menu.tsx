"use client";

import { useId } from "react";
import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface MenuAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  destructive?: boolean;
  /** Only on a phone, because larger screens show it as a button. */
  phoneOnly?: boolean;
}

/** Escape and outside clicks close it. */
export function MoreMenu({ actions }: { actions: MenuAction[] }) {
  const id = useId();

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        className={buttonClass({ variant: "ghost", size: "sm", icon: true })}
        aria-label="More actions"
        aria-haspopup="menu"
      >
        <MoreHorizontal aria-hidden />
      </button>
      <ul id={id} popover="auto" role="menu" className="dropdown menu end">
        {actions.map(({ label, icon: Icon, onClick, destructive, phoneOnly }) => (
          <li key={label} role="none" className={cn(phoneOnly && "sm:hidden")}>
            <button
              type="button"
              role="menuitem"
              className={destructive ? "danger" : undefined}
              onClick={(e) => {
                e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
                onClick();
              }}
            >
              <Icon aria-hidden />
              {label}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
