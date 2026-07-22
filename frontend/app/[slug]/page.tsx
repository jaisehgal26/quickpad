import { NoteEditorPage } from "@/components/notes/note-editor-page";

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
