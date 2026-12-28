"use client";

import { useState } from "react";
import Link from "next/link";
import { MessagePage } from "@/components/layout/message-page";
import { Button, buttonClass } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/error-text";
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
        ? "Nobody has written at this address yet. Create the note and it is yours to start."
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
    <MessagePage
      binding={slug}
      title={showCreate ? "A blank page" : "Note unavailable"}
      description={description}
    >
      <div className="flex flex-wrap gap-2">
        {showCreate && (
          <Button variant="primary" onClick={() => void handleCreate()} loading={creating}>
            Create this note
          </Button>
        )}
        <Link href="/" className={buttonClass()}>
          {showCreate ? "Back to the pad" : "Start a new note"}
        </Link>
      </div>
      <ErrorText>{error}</ErrorText>
    </MessagePage>
  );
}
