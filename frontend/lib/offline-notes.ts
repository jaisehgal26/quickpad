import type { Note } from "@/lib/api";

/**
 * The notes opened on this device, so they also open without a connection. This holds only what the
 * page needs around the text. The text is in IndexedDB. Protected notes are left out, because
 * nothing could check their password offline.
 */
const NOTES_KEY = "quickpad:offline-notes";
const UNSENT_PREFIX = "quickpad:unsent:";
const MAX_NOTES = 20;

export const textDatabase = (slug: string) => `quickpad-${slug}`;

function readNotes(): Note[] {
  try {
    const notes: unknown = JSON.parse(localStorage.getItem(NOTES_KEY) ?? "[]");
    return Array.isArray(notes) ? notes : [];
  } catch {
    return [];
  }
}

function writeNotes(notes: Note[]) {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch {
    // Storage is full or blocked. Notes then only open online.
  }
}

const isLive = (note: Note) => !note.expires_at || new Date(note.expires_at).getTime() > Date.now();

export function offlineNotes(): Note[] {
  return readNotes().filter(isLive);
}

export function offlineNote(slug: string): Note | null {
  return offlineNotes().find((note) => note.slug === slug) ?? null;
}

/** Call with every note the server sends. */
export function rememberNote(note: Note) {
  const notes = readNotes();
  const before = notes.find(({ slug }) => slug === note.slug);
  // Someone made a new note at an old address. The old text must not end up in it.
  if (before && before.id !== note.id) forgetNote(note.slug);

  const others = notes.filter(({ slug }) => slug !== note.slug);
  if (note.is_password_protected) writeNotes(others);
  else writeNotes([{ ...note, content: null }, ...others].slice(0, MAX_NOTES));
}

/** The note now has a password, so it no longer opens offline. */
export function lockOfflineNote(slug: string) {
  writeNotes(readNotes().filter((note) => note.slug !== slug));
}

/** The note is gone, so its text leaves this device too. */
export function forgetNote(slug: string) {
  lockOfflineNote(slug);
  indexedDB.deleteDatabase(textDatabase(slug));
}

/** Whether this device has text the server never confirmed. It outlives the page. */
export function hasUnsent(noteId: string): boolean {
  try {
    return localStorage.getItem(UNSENT_PREFIX + noteId) !== null;
  } catch {
    return false;
  }
}

export function markUnsent(noteId: string, unsent: boolean) {
  try {
    if (unsent) localStorage.setItem(UNSENT_PREFIX + noteId, "1");
    else localStorage.removeItem(UNSENT_PREFIX + noteId);
  } catch {
    // Without storage, unsent text lasts until the page closes.
  }
}
