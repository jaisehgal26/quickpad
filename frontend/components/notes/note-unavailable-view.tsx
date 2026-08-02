"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { validateCustomSlug } from "@/lib/validation";

type NoteUnavailableReason = "deleted" | "missing" | "expired";

type NoteUnavailableViewProps = {
  slug: string;
  canCreate: boolean;
  reason?: NoteUnavailableReason;
  onCreated: () => void | Promise<void>;
};

export function NoteUnavailableView({
  slug,
  canCreate,
  reason,
  onCreated,
}: NoteUnavailableViewProps) {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const slugValidationError = validateCustomSlug(slug);
  const showCreate = canCreate && !slugValidationError;

  const description =
    reason === "deleted"
      ? "This note was deleted and is no longer available."
      : showCreate
        ? `There is no note at /${slug} yet. You can create it and start writing.`
        : "This note may have expired, been deleted, or does not exist.";

  const handleCreate = async () => {
    setCreating(true);
    setError(null);
    try {
      await api.createNote({ custom_slug: slug });
      await onCreated();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to create note");
      setCreating(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center sm:py-24">
      <h1 className="text-xl font-medium">Note unavailable</h1>
      <p className="max-w-sm text-neutral-500">
        {description}
      </p>

      {showCreate && (
        <Button size="lg" onClick={() => void handleCreate()} disabled={creating}>
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Create this note
        </Button>
      )}

      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      <Link
        href="/"
        className={`cursor-pointer text-sm text-violet-600 hover:underline ${creating ? "pointer-events-none opacity-50" : ""}`}
        aria-disabled={creating}
      >
        Back to home
      </Link>
    </div>
  );
}
