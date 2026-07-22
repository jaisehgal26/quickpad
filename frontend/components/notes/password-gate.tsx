"use client";

import { useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { saveAccessToken } from "@/lib/storage";

export function PasswordGate({
  slug,
  onUnlocked,
}: {
  slug: string;
  onUnlocked?: () => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await api.unlockNote(slug, password);
      saveAccessToken(slug, result.access_token, result.expires_at);
      onUnlocked?.();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Unlock failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:py-16">
      <div className="w-full max-w-sm space-y-6 rounded-lg border border-neutral-200 p-4 sm:p-6">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-neutral-500" aria-hidden />
          <h1 className="text-lg font-medium">Protected note</h1>
        </div>
        <p className="text-sm text-neutral-500">
          Enter the password to unlock this note for 1 hour.
        </p>
        <form onSubmit={unlock} className="space-y-4">
          <div>
            <label htmlFor="password" className="sr-only">
              Password
            </label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoFocus
              aria-invalid={!!error}
              aria-describedby={error ? "password-error" : undefined}
            />
          </div>
          {error && (
            <p id="password-error" className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={loading || !password}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Unlock for 1 hour
          </Button>
        </form>
        <Link href="/" className="block text-center text-sm text-neutral-500 hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  );
}
