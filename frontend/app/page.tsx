import { Desk, DeskHeader } from "@/components/layout/desk";
import { NewNotePad } from "@/components/notes/new-note-pad";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "QuickPad — Free Collaborative Online Notepad",
  description:
    "Create and share notes instantly. Real-time collaboration, password protection, and no account required.",
  path: "/",
  keywords: ["free online notepad", "collaborative writing tool"],
});

export default function HomePage() {
  return (
    <Desk>
      <DeskHeader />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto grid min-h-full max-w-6xl content-center items-center gap-x-16 gap-y-8 px-4 py-6 grid-cols-1 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
          <div className="max-lg:mx-auto max-lg:w-full max-lg:max-w-lg">
            <h1 className="font-display text-4xl leading-[1.08] sm:text-5xl lg:text-6xl">
              Write it down. Pass it on.
            </h1>
            <p className="mt-4 max-w-sm text-muted lg:mt-6 lg:text-lg">
              Start on the pad. Tear off the sheet and it gets its own link, where anyone you share
              it with can write along. No account.
            </p>
          </div>
          <div className="flex min-w-0 justify-center">
            <NewNotePad />
          </div>
        </div>
      </main>
    </Desk>
  );
}
