"use client";

import { useEffect, useState } from "react";
import { History, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, type Version } from "@/lib/api";
import { getManagementToken } from "@/lib/storage";
import { formatRelativeTime } from "@/lib/utils";

export function VersionHistory({
  slug,
  open,
  onClose,
}: {
  slug: string;
  open: boolean;
  onClose: () => void;
}) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!open || loaded) return;
    const mgmt = getManagementToken(slug);
    const access = sessionStorage.getItem(`quickpad:access:${slug}`);
    api
      .listVersions(slug, {
        managementToken: mgmt ?? undefined,
        accessToken: access ?? undefined,
      })
      .then((data) => {
        setVersions(data.versions);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [open, loaded, slug]);

  if (!open) return null;

  const restore = async (id: string) => {
    const mgmt = getManagementToken(slug);
    if (!mgmt || !confirm("Restore this version? A new version will be created.")) return;
    await api.restoreVersion(slug, id, mgmt);
    onClose();
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-labelledby="history-title">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-neutral-200 bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="history-title" className="flex items-center gap-2 font-medium">
            <History className="h-4 w-4" /> Version history
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
        </div>
        <ul className="space-y-3">
          {versions.map((v) => (
            <li key={v.id} className="rounded-lg border border-neutral-200 p-3">
              <div className="flex items-center justify-between text-sm">
                <span>v{v.version_number}</span>
                <span className="text-neutral-500">{formatRelativeTime(v.created_at)}</span>
              </div>
              <p className="mt-1 truncate text-xs text-neutral-500">{v.title}</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => restore(v.id)}>
                <RotateCcw className="mr-1 h-3 w-3" /> Restore
              </Button>
            </li>
          ))}
          {loaded && versions.length === 0 && (
            <p className="text-sm text-neutral-500">No versions yet.</p>
          )}
        </ul>
      </div>
    </div>
  );
}
