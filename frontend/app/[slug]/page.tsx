import type { Metadata } from "next";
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
  const readonlyToken = view === "readonly" ? token : undefined;

  return <NoteEditorPage slug={slug} readonlyToken={readonlyToken} />;
}
