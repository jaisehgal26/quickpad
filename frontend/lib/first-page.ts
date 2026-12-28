import { getDisplayName, getOrCreateSessionId } from "@/lib/storage";

const SAVE_TIMEOUT_MS = 10_000;

/** Puts text in a new note and resolves once the server has stored it. */
export async function saveFirstPage(slug: string, text: string): Promise<void> {
  // Loaded only here, so the home page stays small.
  const { NoteCollaboration } = await import("@/lib/collaboration");

  await new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer);
      note.destroy();
      if (error) reject(error);
      else resolve();
    };
    const fail = () => finish(new Error("Could not save the note"));
    const timer = setTimeout(fail, SAVE_TIMEOUT_MS);

    const note = new NoteCollaboration({
      slug,
      sessionId: getOrCreateSessionId(),
      onSaveStatusChange: ({ state }) => {
        if (state === "saved") finish();
      },
      onAuthRequired: fail,
      onNoteUnavailable: fail,
    });
    note.setLocalUser({ id: note.connectionId, name: getDisplayName(), color: "#6437a2" });
    note.write(text);
    note.connect();
  });
}
