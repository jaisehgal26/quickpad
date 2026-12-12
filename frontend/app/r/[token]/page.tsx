import type { Metadata } from "next";
import { ReadonlyNoteView } from "@/components/notes/readonly-note-view";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Shared note — read only",
  description: "A read-only note shared on QuickPad.",
  path: "/r",
  noIndex: true,
});

export default async function ReadonlyNotePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ReadonlyNoteView token={token} />;
}
