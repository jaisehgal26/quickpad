"use client";

import { useEffect } from "react";

/** Loads the UI Kit's script after hydration, so it and React never change the page at the same time. */
export function KitBehavior() {
  useEffect(() => {
    void import("@jaisehgal26/ui-kit/ui-kit.js");
  }, []);
  return null;
}
