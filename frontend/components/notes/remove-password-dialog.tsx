"use client";

import { useEffect, useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError, type Note } from "@/lib/api";
import { clearAccessToken } from "@/lib/storage";

export function RemovePasswordDialog({
  note,
  open,
  onClose,
  onRemoved,
}: {
  note: Note;
  open: boolean;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setPassword("");
      setError(null);
      setLoading(false);
    }
  }, [open]);

  if (!open) return null;

  const removePassword = async () => {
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
    <div
      className="dialog-overlay z-[60]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="remove-password-title"
      onClick={onClose}
    >
      <div className="dialog-panel" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-600">
            <Lock className="h-5 w-5" aria-hidden />
          </div>
          <div>
            <h2 id="remove-password-title" className="text-lg font-medium text-neutral-900">
              Remove password?
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Enter the current password to remove protection from this note.
            </p>
          </div>
        </div>

        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Current password"
          autoFocus
          aria-invalid={!!error}
          aria-describedby={error ? "remove-password-error" : undefined}
          className="mb-4"
        />

        {error && (
          <p id="remove-password-error" className="mb-4 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <div className="dialog-actions">
          <Button variant="ghost" onClick={onClose} disabled={loading} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button
            onClick={removePassword}
            disabled={loading || !password}
            className="w-full sm:w-auto"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Remove password"}
          </Button>
        </div>
      </div>
    </div>
  );
}
