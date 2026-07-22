"use client";

import Link from "next/link";
import {
  Plus,
  Lock,
  Pencil,
  Users,
  Wrench,
  Share2,
} from "lucide-react";
import { type Note } from "@/lib/api";
import { type AwarenessUser } from "@/lib/collaboration";

interface NotepadHeaderProps {
  note: Note;
  presence: AwarenessUser[];
  onHistory: () => void;
  onSettings: () => void;
  onShare: () => void;
}

function IconButton({
  label,
  onClick,
  children,
  href,
  active,
}: {
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
  href?: string;
  active?: boolean;
}) {
  const className = `flex h-9 w-9 items-center justify-center rounded text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800 ${
    active ? "text-violet-600" : ""
  }`;

  if (href) {
    return (
      <Link href={href} className={className} aria-label={label} title={label}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={className} aria-label={label} title={label}>
      {children}
    </button>
  );
}

export function NotepadHeader({
  note,
  presence,
  onHistory,
  onSettings,
  onShare,
}: NotepadHeaderProps) {
  return (
    <header className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
      <Link href="/" className="flex items-center gap-2 text-lg font-normal tracking-tight text-neutral-800">
        <span className="text-violet-600" aria-hidden>
          ✎
        </span>
        quickpad
      </Link>

      <div className="flex items-center gap-0.5">
        <IconButton label="New note" href="/">
          <Plus className="h-4 w-4" />
        </IconButton>
        <IconButton label="Password & access" onClick={onSettings} active={note.is_password_protected}>
          <Lock className="h-4 w-4" />
        </IconButton>
        <IconButton label="Version history" onClick={onHistory}>
          <Pencil className="h-4 w-4" />
        </IconButton>
        {presence.length > 0 && (
          <div
            className="flex h-9 items-center gap-1 px-2 text-xs text-neutral-500"
            title={`${presence.length} collaborator${presence.length === 1 ? "" : "s"}`}
          >
            <Users className="h-4 w-4" />
            <span>{presence.length}</span>
          </div>
        )}
        <IconButton label="Settings" onClick={onSettings}>
          <Wrench className="h-4 w-4" />
        </IconButton>
        <IconButton label="Share" onClick={onShare}>
          <Share2 className="h-4 w-4" />
        </IconButton>
      </div>
    </header>
  );
}
