export function noteExportFilename(title: string, slug: string): string {
  const base = title.trim() || slug;
  const safe = base.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "");
  return safe || "note";
}

export async function copyNoteContent(content: string): Promise<void> {
  await navigator.clipboard.writeText(content);
}

export function exportNoteAsTxt(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".txt") ? filename : `${filename}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}
