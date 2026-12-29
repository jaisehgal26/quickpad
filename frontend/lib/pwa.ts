"use client";

import { useSyncExternalStore } from "react";

/** Chrome and Edge send this when the app can be installed. Safari and Firefox never do. */
type InstallPrompt = Event & { prompt: () => Promise<unknown> };

let installPrompt: InstallPrompt | null = null;
const listeners = new Set<() => void>();

function setInstallPrompt(next: InstallPrompt | null) {
  installPrompt = next;
  listeners.forEach((listener) => listener());
}

/** Runs once, when the app starts. */
export function startPwa() {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setInstallPrompt(event as InstallPrompt);
  });
  window.addEventListener("appinstalled", () => setInstallPrompt(null));

  navigator.serviceWorker
    .register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD_ID}`)
    .catch((error) => console.warn("Offline use is not available", error));
}

/** Asks the browser to install the app, or null when it cannot be installed here. */
export function useInstall(): (() => void) | null {
  const prompt = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => installPrompt,
    () => null,
  );
  if (!prompt) return null;
  return () => {
    setInstallPrompt(null); // The browser allows each one to be used once.
    void prompt.prompt();
  };
}
