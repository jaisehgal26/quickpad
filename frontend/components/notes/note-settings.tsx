"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { api, type Note } from "@/lib/api";
import { clearAccessToken, getAccessToken } from "@/lib/storage";
import { RemovePasswordDialog } from "@/components/notes/remove-password-dialog";

export function NoteSettings({
  note,
  open,
  onClose,
  onPasswordRequired,
  onPasswordRemoved,
}: {
  note: Note;
  open: boolean;
  onClose: () => void;
  onPasswordRequired: () => void;
  onPasswordRemoved: () => void;
}) {
  const [removeOpen, setRemoveOpen] = useState(false);

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Password"
        description={
          note.is_password_protected
            ? "This note is password protected. Unlocks last 1 hour, then the password is required again."
            : "Set a password, and only people who know it can open this note."
        }
      >
        {note.is_password_protected ? (
          <Button onClick={() => setRemoveOpen(true)}>Remove password</Button>
        ) : (
          <SetPasswordForm
            note={note}
            onSaved={() => {
              onClose();
              onPasswordRequired();
            }}
          />
        )}
      </Modal>

      <RemovePasswordDialog
        note={note}
        open={removeOpen}
        onClose={() => setRemoveOpen(false)}
        onRemoved={() => {
          onClose();
          onPasswordRemoved();
        }}
      />
    </>
  );
}

function SetPasswordForm({ note, onSaved }: { note: Note; onSaved: () => void }) {
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setSaving(true);
    try {
      await api.setPassword(note.slug, password, getAccessToken(note.slug) ?? undefined);
      clearAccessToken(note.slug);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="flex gap-2">
      <Input
        type="password"
        placeholder="Set password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        aria-label="Password"
        autoComplete="new-password"
        className="min-w-0 flex-1"
        data-autofocus
      />
      <Button type="submit" variant="primary" disabled={!password} loading={saving}>
        Save
      </Button>
    </form>
  );
}
