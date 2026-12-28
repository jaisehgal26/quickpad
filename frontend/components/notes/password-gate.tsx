"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Desk, DeskHeader } from "@/components/layout/desk";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/error-text";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { saveAccessToken } from "@/lib/storage";

/** The flap is up before the sheet takes the envelope's place. */
const OPENING_MS = 450;

/** A protected note is a sealed envelope. The right password lifts the flap. */
export function PasswordGate({
  slug,
  onUnlocked,
}: {
  slug: string;
  onUnlocked: () => Promise<void>;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await api.unlockNote(slug, password);
      saveAccessToken(slug, result.access_token, result.expires_at);
      setOpen(true);
      await new Promise((done) => setTimeout(done, OPENING_MS));
      await onUnlocked();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Unlock failed");
      setLoading(false);
    }
  };

  return (
    <Desk>
      <DeskHeader />
      <main className="grid flex-1 place-items-center overflow-y-auto px-4 py-8">
        <div className="envelope relative w-full max-w-lg" data-open={open || undefined}>
          <div className="paper grid justify-items-center gap-5 rounded-lg px-6 pt-46 pb-9 text-center sm:px-12">
            <div>
              <h1 className="font-display text-3xl">Protected note</h1>
              <p className="mt-2 text-balance text-muted">
                <span className="font-medium break-all text-ink">{slug}</span> is sealed. The
                password opens it for 1 hour.
              </p>
            </div>
            <form onSubmit={unlock} className="grid w-full max-w-80 gap-3">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoFocus
                aria-label="Password"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "password-error" : undefined}
              />
              <Button type="submit" variant="primary" loading={loading} disabled={!password}>
                Unlock for 1 hour
              </Button>
              {/* Keeps its height, so the envelope stays the same size. */}
              <div className="min-h-5">
                <ErrorText id="password-error">{error}</ErrorText>
              </div>
            </form>
          </div>
          <div className="flap absolute inset-x-0 top-0 rounded-t-lg" aria-hidden />
          <span
            className="seal absolute top-26 left-1/2 grid size-14 -translate-x-1/2 place-items-center rounded-full text-white"
            aria-hidden
          >
            <Lock className="size-5" />
          </span>
        </div>
      </main>
    </Desk>
  );
}
