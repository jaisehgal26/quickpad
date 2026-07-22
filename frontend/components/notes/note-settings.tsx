"use client";

import { useState } from "react";
import { Settings, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, type Note } from "@/lib/api";
import { getManagementToken } from "@/lib/storage";
import { useRouter } from "next/navigation";

export function NoteSettings({
  note,
  open,
  onClose,
}: {
  note: Note;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const mgmt = getManagementToken(note.slug);

  if (!open) return null;

  const deleteNote = async () => {
    if (!mgmt || !confirm('Type "delete" to confirm')) return;
    await api.deleteNote(note.slug, mgmt);
    router.push("/");
  };

  const toggleReadOnly = async () => {
    if (!mgmt) return;
    await api.updatePermissions(note.slug, !note.is_read_only, mgmt);
    onClose();
    window.location.reload();
  };

  const setPasswordProtection = async () => {
    if (!mgmt || !password) return;
    await api.setPassword(note.slug, password, mgmt);
    setPassword("");
    onClose();
    window.location.reload();
  };

  const toggleBurn = async () => {
    if (!mgmt || !confirm("Enable burn-after-reading? This cannot be undone easily.")) return;
    await api.updateBurn(note.slug, !note.burn_after_reading, mgmt);
    onClose();
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-labelledby="settings-title">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-neutral-200 bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="settings-title" className="flex items-center gap-2 font-medium">
            <Settings className="h-4 w-4" /> Settings
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
        </div>

        <section className="mb-6 space-y-2">
          <h3 className="text-xs font-medium uppercase text-neutral-500">Access</h3>
          <Button variant="outline" className="w-full" onClick={toggleReadOnly}>
            {note.is_read_only ? "Make editable" : "Make read-only"}
          </Button>
          <div className="flex gap-2">
            <Input
              type="password"
              placeholder="Set password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label="Password"
            />
            <Button onClick={setPasswordProtection}>Save</Button>
          </div>
        </section>

        <section className="mb-6 space-y-2">
          <h3 className="text-xs font-medium uppercase text-neutral-500">Lifecycle</h3>
          <Button variant="outline" className="w-full" onClick={toggleBurn}>
            {note.burn_after_reading ? "Disable burn-after-reading" : "Enable burn-after-reading"}
          </Button>
        </section>

        <section className="space-y-2 border-t border-neutral-200 pt-4">
          <h3 className="text-xs font-medium uppercase text-red-600">Danger zone</h3>
          <Button variant="destructive" className="w-full" onClick={deleteNote}>
            <Trash2 className="mr-1 h-4 w-4" /> Delete note
          </Button>
        </section>
      </div>
    </div>
  );
}
