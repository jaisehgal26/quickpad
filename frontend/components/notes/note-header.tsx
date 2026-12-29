"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Download, Home, KeyRound, Lock, LockOpen, MonitorDown, Share2, Trash2 } from "lucide-react";
import { DeskHeader } from "@/components/layout/desk";
import { ModeToggle } from "@/components/layout/mode-toggle";
import { EditorStatusBar } from "@/components/notes/editor-status-bar";
import { People } from "@/components/notes/people";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { MoreMenu } from "@/components/ui/more-menu";
import type { Note } from "@/lib/api";
import type { AwarenessUser, ConnectionState, SaveStatus } from "@/lib/collaboration";
import { useInstall } from "@/lib/pwa";
import { copyNoteContent, exportNoteAsTxt, noteExportFilename } from "@/lib/note-export";

interface NoteHeaderProps {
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

export function NoteHeader({
  note,
  content,
  presence,
  connectionState,
  saveStatus,
  onSettings,
  onShare,
  onDelete,
  onToggleReadOnly,
}: NoteHeaderProps) {
  const router = useRouter();
  const install = useInstall();
  const [copied, setCopied] = useState(false);
  const LockIcon = note.is_read_only ? Lock : LockOpen;
  const lockLabel = note.is_read_only ? "Unlock note" : "Lock note (read-only)";

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <DeskHeader>
      <span className="binding min-w-0 truncate rounded-full px-3 py-1 text-sm font-medium sm:ml-3">
        <span className="sr-only">Address: </span>
        {note.slug}
      </span>
      <div className="min-w-0 max-sm:hidden sm:ml-2">
        {copied ? (
          <span className="text-xs text-muted" role="status">
            Copied
          </span>
        ) : (
          <EditorStatusBar connectionState={connectionState} saveStatus={saveStatus} />
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1">
        <People people={presence} />
        <div className="flex gap-1 max-sm:hidden">
          <IconButton
            label={lockLabel}
            variant={note.is_read_only ? "soft" : "ghost"}
            onClick={onToggleReadOnly}
          >
            <LockIcon aria-hidden />
          </IconButton>
          <IconButton label="Password" onClick={onSettings}>
            <KeyRound aria-hidden />
          </IconButton>
        </div>
        <ModeToggle />
        <MoreMenu
          actions={[
            { label: "New note", icon: Home, onClick: () => router.push("/") },
            { label: lockLabel, icon: LockIcon, onClick: onToggleReadOnly, phoneOnly: true },
            { label: "Password", icon: KeyRound, onClick: onSettings, phoneOnly: true },
            {
              label: "Copy all",
              icon: Copy,
              onClick: () => void copyNoteContent(content).then(() => setCopied(true)),
            },
            {
              label: "Export as .txt",
              icon: Download,
              onClick: () => exportNoteAsTxt(content, noteExportFilename(note.title, note.slug)),
            },
            ...(install ? [{ label: "Install QuickPad", icon: MonitorDown, onClick: install }] : []),
            { label: "Delete note", icon: Trash2, onClick: onDelete, destructive: true },
          ]}
        />
        <Button
          variant="neutral"
          size="sm"
          className="ml-1"
          onClick={onShare}
          aria-label="Share note"
        >
          <Share2 aria-hidden />
          Share
        </Button>
      </div>
    </DeskHeader>
  );
}
