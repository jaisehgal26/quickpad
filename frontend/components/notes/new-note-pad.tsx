"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pad } from "@/components/layout/pad";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/error-text";
import { api, ApiError } from "@/lib/api";
import { saveFirstPage } from "@/lib/first-page";
import { notePath } from "@/lib/note-path";
import { cn } from "@/lib/utils";
import { validateCustomSlug } from "@/lib/validation";

const CHECK_DELAY_MS = 300;

/** `for` is the address an answer belongs to, so a late one is never shown for another. */
type Answer = { for: string; message: string | null };

export function NewNotePad() {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [torn, setTorn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  // The note, once it exists. If only saving the text failed, the next try uses it again.
  const made = useRef<{ address: string; slug: string } | null>(null);

  const invalid = address.length >= 3 ? validateCustomSlug(address) : null;
  const checkable = address.length >= 3 && !invalid;
  const checked = answer?.for === address ? answer : null;
  const problem = invalid ?? checked?.message ?? null;

  useEffect(() => {
    // Ready to type, but without opening the keyboard on a phone.
    if (window.matchMedia("(hover: hover)").matches) {
      textRef.current?.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    if (!checkable) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api
        .checkAvailability(address, controller.signal)
        .then((result) =>
          setAnswer({
            for: address,
            message: result.available ? null : (result.message ?? "This address is taken"),
          }),
        )
        .catch(() => {
          // No answer is fine: creating the note checks the address again.
        });
    }, CHECK_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [address, checkable]);

  const hint = !address
    ? "Leave it empty and we'll pick one."
    : !checkable
      ? "At least 3 characters."
      : checked
        ? "This address is free."
        : "Checking…";

  const tearOff = async () => {
    if (busy) return;
    const wrong = address ? (validateCustomSlug(address) ?? problem) : null;
    if (wrong) {
      setAnswer({ for: address, message: wrong });
      addressRef.current?.focus();
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (made.current?.address !== address) {
        const { note } = await api.createNote(address ? { custom_slug: address } : {});
        made.current = { address, slug: note.slug };
      }
      const { slug } = made.current;
      if (text) {
        try {
          await saveFirstPage(slug, text);
        } catch {
          setError("Your text could not be saved. It is still here, so try again.");
          setBusy(false);
          return;
        }
      }
      setTorn(true);
      router.push(notePath(slug));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not create the note. Try again.");
      setBusy(false);
    }
  };

  return (
    <form
      className="w-full max-w-lg"
      onSubmit={(e) => {
        e.preventDefault();
        void tearOff();
      }}
    >
      <Pad
        torn={torn}
        binding={
          <>
            <label className="flex items-baseline font-medium">
              <span className="sr-only">Choose an address</span>
              <span className="shrink-0" aria-hidden>
                quickpad /&nbsp;
              </span>
              <input
                ref={addressRef}
                value={address}
                onChange={(e) =>
                  setAddress(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                }
                placeholder="any-name"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={50}
                className="min-w-0 flex-1 border-b-2 border-dashed border-current/40 bg-transparent py-0.5 outline-none placeholder:text-current/65 focus:border-solid focus:border-current"
                aria-invalid={problem ? true : undefined}
                aria-describedby="address-hint"
              />
            </label>
            <p
              id="address-hint"
              role="status"
              className={cn("mt-1.5 truncate text-sm", problem ? "text-danger-text" : "text-muted")}
            >
              {problem ?? hint}
            </p>
          </>
        }
      >
        <textarea
          ref={textRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              void tearOff();
            }
          }}
          readOnly={busy}
          placeholder="Start writing…"
          aria-label="Your note"
          className="ruled block h-54 w-full resize-none bg-transparent text-[17px] outline-none placeholder:text-muted sm:h-63"
        />
        <div className="mt-5 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
          <Button type="submit" variant="primary" size="lg" loading={busy} className="max-sm:w-full">
            Tear off this sheet
          </Button>
          {error ? (
            <div className="min-w-0 flex-1">
              <ErrorText>{error}</ErrorText>
            </div>
          ) : (
            <span className="text-sm text-muted max-sm:hidden">
              or press <kbd className="kbd sm">Ctrl</kbd> <kbd className="kbd sm">Enter</kbd>
            </span>
          )}
        </div>
      </Pad>
    </form>
  );
}
