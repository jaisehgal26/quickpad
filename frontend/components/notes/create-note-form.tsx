"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { notePath } from "@/lib/note-path";
import { validateCustomSlug } from "@/lib/validation";

const SLUG_CHECK_DEBOUNCE_MS = 300;

export function CreateNoteForm() {
  const router = useRouter();
  const [customSlug, setCustomSlug] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);
  const [availability, setAvailability] = useState<
    "idle" | "checking" | "available" | "taken" | "reserved" | "invalid"
  >("idle");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validationError =
    customSlug.length >= 3 ? validateCustomSlug(customSlug) : null;
  const slugError = validationError ?? apiError;
  const canCheckAvailability = customSlug.length >= 3 && !validationError;

  useEffect(() => {
    if (!canCheckAvailability) return;

    const controller = new AbortController();
    let cancelled = false;

    const timer = window.setTimeout(() => {
      setAvailability("checking");
      setApiError(null);

      void api
        .checkAvailability(customSlug, controller.signal)
        .then((result) => {
          if (cancelled) return;

          if (result.available) {
            setAvailability("available");
            setApiError(null);
            return;
          }

          const status =
            result.reason === "reserved"
              ? "reserved"
              : result.reason === "invalid"
                ? "invalid"
                : "taken";
          setAvailability(status);
          setApiError(result.message ?? "URL unavailable");
        })
        .catch(() => {
          if (cancelled || controller.signal.aborted) return;
          setAvailability("idle");
        });
    }, SLUG_CHECK_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [customSlug, canCheckAvailability]);

  const handleSlugChange = (value: string) => {
    const cleaned = value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    setCustomSlug(cleaned);
    setAvailability("idle");
    setApiError(null);
  };

  const createNote = async (useCustom: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.createNote(
        useCustom && customSlug ? { custom_slug: customSlug } : {},
      );
      router.push(notePath(result.note.slug));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to create note");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-4 px-1 sm:px-0">
      <Button size="lg" onClick={() => createNote(false)} disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Create a note
      </Button>

      <div className="flex flex-col gap-2">
        <label htmlFor="custom-slug" className="text-sm text-neutral-600">
          Or choose a custom URL
        </label>
          <Input
            id="custom-slug"
            className="min-w-0"
            value={customSlug}
            onChange={(e) => handleSlugChange(e.target.value)}
            placeholder="my-note"
            aria-describedby={slugError ? "slug-error" : undefined}
          />
        {slugError && (
          <p id="slug-error" className="text-sm text-red-600" role="alert">
            {slugError}
          </p>
        )}
        {availability === "checking" && canCheckAvailability && (
          <p className="text-sm text-neutral-400">Checking availability…</p>
        )}
        {availability === "available" && (
          <p className="text-sm text-teal-600">URL is available</p>
        )}
        {canCheckAvailability && availability === "available" && (
          <Button variant="outline" onClick={() => createNote(true)} disabled={loading}>
            Create with custom URL
          </Button>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
