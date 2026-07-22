"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { QuickPadLogo } from "@/components/layout/quickpad-logo";
import {
  Home,
  Lock,
  LockOpen,
  Trash2,
  Users,
  Wrench,
  Share2,
  Copy,
  Download,
} from "lucide-react";
import { type Note } from "@/lib/api";
import { type AwarenessUser, type ConnectionState, type SaveStatus } from "@/lib/collaboration";
import { EditorStatusBar } from "@/components/notes/editor-status-bar";
import { NoteActionButtons } from "@/components/notes/note-action-buttons";
import { HeaderOverflowMenu } from "@/components/notes/header-overflow-menu";
import { copyNoteContent, exportNoteAsTxt, noteExportFilename } from "@/lib/note-export";

interface NotepadHeaderProps {
  note: Note;
  content: string;
  presence: AwarenessUser[];
  connectionState: ConnectionState;
  saveStatus: SaveStatus;
  onSettings: () => void;
  onShare: () => void;
  onDelete: () => void;
  onToggleReadOnly: () => void;
}

function IconButton({
  label,
  onClick,
  children,
  href,
  active,
  className = "",
}: {
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
  href?: string;
  active?: boolean;
  className?: string;
}) {
  const baseClassName = `flex h-9 w-9 items-center justify-center rounded text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800 ${
    active ? "text-violet-600" : ""
  } ${className}`;

  if (href) {
    return (
      <Link href={href} className={baseClassName} aria-label={label} title={label}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={baseClassName} aria-label={label} title={label}>
      {children}
    </button>
  );
}

function ShareButton({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 w-9 items-center justify-center gap-1 rounded border border-violet-200 bg-violet-50 text-xs font-medium text-violet-700 transition-colors hover:bg-violet-100 sm:w-auto sm:px-2.5 ${className}`}
      aria-label="Share note"
      title="Share"
    >
      <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="hidden sm:inline">Share</span>
    </button>
  );
}

export function NotepadHeader({
  note,
  content,
  presence,
  connectionState,
  saveStatus,
  onSettings,
  onShare,
  onDelete,
  onToggleReadOnly,
}: NotepadHeaderProps) {
  const router = useRouter();
  const exportFilename = noteExportFilename(note.title, note.slug);
  const lockLabel = note.is_read_only ? "Unlock note" : "Lock note (read-only)";

  const overflowActions = [
    {
      label: "Home",
      icon: <Home className="h-4 w-4" aria-hidden />,
      onClick: () => router.push("/"),
    },
    {
      label: lockLabel,
      icon: note.is_read_only ? (
        <Lock className="h-4 w-4" aria-hidden />
      ) : (
        <LockOpen className="h-4 w-4" aria-hidden />
      ),
      onClick: onToggleReadOnly,
    },
    {
      label: "Settings",
      icon: <Wrench className="h-4 w-4" aria-hidden />,
      onClick: onSettings,
    },
    {
      label: "Copy all",
      icon: <Copy className="h-4 w-4" aria-hidden />,
      onClick: () => {
        void copyNoteContent(content);
      },
    },
    {
      label: "Export as .txt",
      icon: <Download className="h-4 w-4" aria-hidden />,
      onClick: () => exportNoteAsTxt(content, exportFilename),
    },
    {
      label: "Delete note",
      icon: <Trash2 className="h-4 w-4" aria-hidden />,
      onClick: onDelete,
      destructive: true,
    },
  ];

  return (
    <header className="flex h-14 shrink-0 min-w-0 items-center justify-between gap-2 border-b border-neutral-100 px-3 sm:px-5">
      <Link
        href="/"
        className="flex h-9 shrink-0 items-center rounded-md transition-opacity hover:opacity-90"
      >
        <QuickPadLogo className="max-sm:[&>span:last-child]:hidden" />
      </Link>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-1 sm:gap-2">
        <div className="hidden h-9 min-w-0 max-w-[10rem] items-center border-r border-neutral-200 pr-2 sm:flex md:max-w-[14rem] lg:max-w-[22rem] lg:pr-3">
          <EditorStatusBar connectionState={connectionState} saveStatus={saveStatus} />
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <div className="hidden items-center gap-0.5 md:flex">
            <IconButton label="Home" href="/">
              <Home className="h-4 w-4" />
            </IconButton>
            <IconButton
              label={lockLabel}
              onClick={onToggleReadOnly}
              active={note.is_read_only}
            >
              {note.is_read_only ? (
                <Lock className="h-4 w-4" />
              ) : (
                <LockOpen className="h-4 w-4" />
              )}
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
            <NoteActionButtons content={content} filename={exportFilename} />
            <IconButton label="Delete note" onClick={onDelete}>
              <Trash2 className="h-4 w-4 text-red-500" />
            </IconButton>
          </div>

          <ShareButton onClick={onShare} className="ml-0.5" />
          <HeaderOverflowMenu actions={overflowActions} />
        </div>
      </div>
    </header>
  );
}
