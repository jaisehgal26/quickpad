import { describe, expect, it } from "vitest";
import { noteExportFilename } from "@/lib/note-export";

describe("noteExportFilename", () => {
  it("uses title when present", () => {
    expect(noteExportFilename("My Note", "abc123")).toBe("My-Note");
  });

  it("falls back to slug when title is empty", () => {
    expect(noteExportFilename("  ", "my-slug")).toBe("my-slug");
  });

  it("falls back to note when both are unusable", () => {
    expect(noteExportFilename("!!!", "---")).toBe("note");
  });
});
