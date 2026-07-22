"use client";

import dynamic from "next/dynamic";

export const RecentNotes = dynamic(
  () => import("@/components/notes/recent-notes").then((m) => m.RecentNotes),
  { ssr: false },
);
