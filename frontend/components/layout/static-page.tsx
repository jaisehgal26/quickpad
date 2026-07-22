import Link from "next/link";
import { NotepadShell } from "@/components/layout/notepad-shell";

export function StaticPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <NotepadShell>
      <header className="border-b border-neutral-100 px-6 py-4">
        <Link href="/" className="text-sm text-violet-600 hover:underline">
          ← Back to QuickPad
        </Link>
        <h1 className="mt-2 text-2xl font-normal text-neutral-800">{title}</h1>
      </header>
      <article className="space-y-6 px-6 py-8 text-sm leading-relaxed text-neutral-700">
        {children}
      </article>
    </NotepadShell>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-medium text-neutral-800">{title}</h2>
      {children}
    </section>
  );
}
