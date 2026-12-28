"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/error-text";
import { Input } from "@/components/ui/input";
import { Modal, ModalActions } from "@/components/ui/modal";
import { api, ApiError, type Note } from "@/lib/api";
import { clearAccessToken } from "@/lib/storage";

interface RemovePasswordProps {
  note: Note;
  onClose: () => void;
  onRemoved: () => void;
}

export function RemovePasswordDialog({ open, ...props }: RemovePasswordProps & { open: boolean }) {
  return (
    <Modal
      open={open}
      onClose={props.onClose}
      title="Remove password?"
      description="Enter the current password to remove protection from this note."
    >
      <RemovePasswordForm {...props} />
    </Modal>
  );
}

function RemovePasswordForm({ note, onClose, onRemoved }: RemovePasswordProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const removePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;

    setLoading(true);
    setError(null);

    try {
      await api.removePassword(note.slug, password);
      clearAccessToken(note.slug);
      onClose();
      onRemoved();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not remove password");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={removePassword} className="grid gap-3">
      <Input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Current password"
        aria-label="Current password"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "remove-password-error" : undefined}
        data-autofocus
      />
      <ErrorText id="remove-password-error">{error}</ErrorText>
      <ModalActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={!password} loading={loading}>
          Remove password
        </Button>
      </ModalActions>
    </form>
  );
}
