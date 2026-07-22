"use client";

import Link from "next/link";
import { getRecentNotes } from "@/lib/storage";
import { notePath } from "@/lib/note-path";

export function RecentNotes() {
  const notes = getRecentNotes();
  if (notes.length === 0) return null;

  return (
    <section className="mt-10 text-center">
      <h2 className="mb-3 text-sm font-medium text-neutral-500">Recent notes</h2>
      <ul className="flex flex-wrap justify-center gap-2">
        {notes.map((slug) => (
          <li key={slug}>
            <Link
              href={notePath(slug)}
              className="rounded border border-neutral-200 px-3 py-1.5 text-sm hover:bg-neutral-50"
            >
              {slug}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
