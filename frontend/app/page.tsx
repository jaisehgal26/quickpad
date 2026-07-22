import { NotepadShell } from "@/components/layout/notepad-shell";
import { QuickPadLogo } from "@/components/layout/quickpad-logo";
import { CreateNoteForm } from "@/components/notes/create-note-form";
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
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-100 px-4 sm:px-5">
        <Link href="/" className="flex h-9 items-center rounded-md transition-opacity hover:opacity-90">
          <QuickPadLogo />
        </Link>
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-6 text-center sm:px-8">
        <div className="flex w-full max-w-md flex-col items-center">
          <h1 className="mb-2 text-xl font-normal text-neutral-800 sm:text-2xl">
            Write together. Share with a link.
          </h1>
          <p className="mb-8 max-w-md text-sm text-neutral-500">
            A fast, private collaborative notepad with no account required.
          </p>
          <CreateNoteForm />
        </div>
      </main>
    </NotepadShell>
  );
}
