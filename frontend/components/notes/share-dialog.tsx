"use client";

import { useState, type ReactNode } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyField } from "@/components/ui/copy-field";
import { ErrorText } from "@/components/ui/error-text";
import { Modal } from "@/components/ui/modal";
import { api, type Note } from "@/lib/api";
import { getAccessToken } from "@/lib/storage";
import { noteUrl } from "@/lib/note-path";

/** A strip with two slips on it. Each slip is one way to open the note. */
export function ShareDialog({
  note,
  open,
  onClose,
}: {
  note: Note;
  open: boolean;
  onClose: () => void;
}) {
  const [readonlyUrl, setReadonlyUrl] = useState<string | null>(null);
  const [readonlyBusy, setReadonlyBusy] = useState(false);
  const [readonlyError, setReadonlyError] = useState<string | null>(null);

  const createReadonlyLink = async () => {
    setReadonlyBusy(true);
    setReadonlyError(null);
    try {
      const link = await api.readonlyLink(note.slug, getAccessToken(note.slug) ?? undefined);
      setReadonlyUrl(link.url);
    } catch {
      setReadonlyError("Could not create a read-only link. Try again.");
    } finally {
      setReadonlyBusy(false);
    }
  };

  const conditions = [
    note.is_password_protected && "They also need the password.",
    note.expires_at && `The note is gone after ${new Date(note.expires_at).toLocaleString()}.`,
  ].filter(Boolean);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pass it on"
      description={["Take the slip you need.", ...conditions].join(" ")}
      className="from-below"
    >
      <div className="-mx-6 -mb-6">
        <Slip title="Can write" description="Anyone with this link can read and change the note.">
          <EditLink note={note} />
        </Slip>
        <Slip
          title="Can only read"
          description="They see it live, but can't change it or find the address for writing. A new link turns the last one off."
        >
          {readonlyUrl ? (
            <CopyField
              value={readonlyUrl}
              label="Read-only note URL"
              copyLabel="Copy read-only link"
            />
          ) : (
            <Button onClick={createReadonlyLink} loading={readonlyBusy} className="justify-self-start">
              Create read-only link
            </Button>
          )}
          <ErrorText>{readonlyError}</ErrorText>
        </Slip>
      </div>
    </Modal>
  );
}

function Slip({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="slip perforated grid gap-3 px-6 pt-4 pb-6">
      <div>
        <h3 className="font-medium">{title}</h3>
        <p className="mt-0.5 text-sm text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

/** Only drawn while the dialog is open, so the browser's own address is known. */
function EditLink({ note }: { note: Note }) {
  const url = noteUrl(note.slug, window.location.origin);

  return (
    <CopyField value={url} label="Note URL" copyLabel="Copy link">
      {"share" in navigator && (
        <Button
          icon
          aria-label="Send link"
          onClick={() => {
            // Closing the device's share sheet rejects, and that is not an error.
            navigator.share({ title: `QuickPad: ${note.slug}`, url }).catch(() => {});
          }}
        >
          <Share2 aria-hidden />
        </Button>
      )}
    </CopyField>
  );
}
