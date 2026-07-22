"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { notePath } from "@/lib/note-path";
import { saveManagementToken } from "@/lib/storage";
import { validateCustomSlug } from "@/lib/validation";

export function CreateNoteForm() {
  const router = useRouter();
  const [customSlug, setCustomSlug] = useState("");
  const [slugError, setSlugError] = useState<string | null>(null);
  const [availability, setAvailability] = useState<
    "idle" | "checking" | "available" | "taken" | "reserved" | "invalid"
  >("idle");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkSlug = useCallback(async (slug: string) => {
    const validation = validateCustomSlug(slug);
    if (validation) {
      setSlugError(validation);
      setAvailability("idle");
      return;
    }
    setSlugError(null);
    setAvailability("checking");
    try {
      const result = await api.checkAvailability(slug);
      if (result.available) {
        setAvailability("available");
        setSlugError(null);
        return;
      }
      const status =
        result.reason === "reserved"
          ? "reserved"
          : result.reason === "invalid"
            ? "invalid"
            : "taken";
      setAvailability(status);
      setSlugError(result.message ?? "URL unavailable");
    } catch {
      setAvailability("idle");
    }
  }, []);

  const handleSlugChange = (value: string) => {
    const cleaned = value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    setCustomSlug(cleaned);
    if (cleaned.length >= 3) {
      const timer = setTimeout(() => checkSlug(cleaned), 400);
      return () => clearTimeout(timer);
    }
    setSlugError(null);
    setAvailability("idle");
  };

  const createNote = async (useCustom: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.createNote(
        useCustom && customSlug ? { custom_slug: customSlug } : {},
      );
      saveManagementToken(result.note.slug, result.management_token);
      router.push(notePath(result.note.slug));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to create note");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Button size="lg" onClick={() => createNote(false)} disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Create a note
      </Button>

      <div className="flex flex-col gap-2">
        <label htmlFor="custom-slug" className="text-sm text-neutral-600">
          Or choose a custom URL
        </label>
        <div className="flex gap-2">
          <span className="flex items-center text-sm text-neutral-400">/</span>
          <Input
            id="custom-slug"
            value={customSlug}
            onChange={(e) => handleSlugChange(e.target.value)}
            placeholder="my-note"
            aria-describedby={slugError ? "slug-error" : undefined}
          />
        </div>
        {slugError && (
          <p id="slug-error" className="text-sm text-red-600" role="alert">
            {slugError}
          </p>
        )}
        {availability === "available" && (
          <p className="text-sm text-teal-600">URL is available</p>
        )}
        {customSlug.length >= 3 && !slugError && (
          <Button
            variant="outline"
            onClick={() => createNote(true)}
            disabled={loading || availability === "taken" || availability === "reserved" || availability === "invalid"}
          >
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
