import { NotepadShell } from "@/components/layout/notepad-shell";
import { CreateNoteForm } from "@/components/notes/create-note-form";
import { RecentNotes } from "@/components/notes/recent-notes-loader";
import { createPageMetadata } from "@/lib/seo";
import Link from "next/link";

export const metadata = createPageMetadata({
  title: "QuickPad — Free Collaborative Online Notepad",
  description:
    "Create and share notes instantly. Real-time collaboration, password protection, and no account required.",
  path: "/",
  keywords: ["free online notepad", "collaborative writing tool"],
});

export default function HomePage() {
  return (
    <NotepadShell>
      <header className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-normal tracking-tight text-neutral-800">
          <span className="text-violet-600" aria-hidden>
            ✎
          </span>
          quickpad
        </Link>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <h1 className="mb-2 text-2xl font-normal text-neutral-800">
          Write together. Share with a link.
        </h1>
        <p className="mb-8 max-w-md text-sm text-neutral-500">
          A fast, private collaborative notepad with no account required.
        </p>
        <CreateNoteForm />
        <RecentNotes />
      </main>
    </NotepadShell>
  );
}
