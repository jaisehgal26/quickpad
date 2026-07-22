"use client";

import { useState } from "react";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);

  if (!open) return null;

  const setPasswordProtection = async () => {
    if (!password) return;
    setSaving(true);
    try {
      await api.setPassword(note.slug, password, getAccessToken(note.slug) ?? undefined);
      clearAccessToken(note.slug);
      setPassword("");
      onClose();
      onPasswordRequired();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div
        className="dialog-overlay"
        role="dialog"
        aria-labelledby="settings-title"
        onClick={onClose}
      >
        <div className="dialog-panel" onClick={(e) => e.stopPropagation()}>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 id="settings-title" className="flex items-center gap-2 font-medium">
              <Settings className="h-4 w-4" /> Settings
            </h2>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>

          <section className="space-y-2">
            <h3 className="text-xs font-medium uppercase text-neutral-500">Access</h3>
            {note.is_password_protected ? (
              <div className="space-y-2">
                <p className="text-sm text-neutral-500">
                  This note is password protected. Unlocks last 1 hour, then the password is required again.
                </p>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setRemoveOpen(true)}
                >
                  Remove password
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  type="password"
                  placeholder="Set password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-label="Password"
                  className="min-w-0 flex-1"
                />
                <Button
                  onClick={setPasswordProtection}
                  disabled={saving || !password}
                  className="w-full shrink-0 sm:w-auto"
                >
                  {saving ? "Saving…" : "Save"}
                </Button>
              </div>
            )}
          </section>
        </div>
      </div>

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
