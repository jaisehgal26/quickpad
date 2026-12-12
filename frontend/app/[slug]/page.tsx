import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NoteEditorPage } from "@/components/notes/note-editor-page";
import { createPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  return createPageMetadata({
    title: `${slug} — Note`,
    description: "Private collaborative note on QuickPad.",
    path: `/${slug}`,
    noIndex: true,
  });
}

export default async function NotePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string; token?: string }>;
}) {
  const { slug } = await params;
  const { view, token } = await searchParams;
  // Old read-only links carried the slug. Move them to the slug-free viewer.
  if (view === "readonly" && token) {
    redirect(`/r/${encodeURIComponent(token)}`);
  }

  return <NoteEditorPage slug={slug} />;
}
