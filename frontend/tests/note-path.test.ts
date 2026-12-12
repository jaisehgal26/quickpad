import { notePath, noteReadonlyPath, noteUrl } from "@/lib/note-path";

describe("notePath", () => {
  it("builds root-level note paths", () => {
    expect(notePath("my-note")).toBe("/my-note");
  });
});

describe("noteUrl", () => {
  it("builds absolute note urls", () => {
    expect(noteUrl("my-note", "https://quickpad.jaisehgal.com")).toBe(
      "https://quickpad.jaisehgal.com/my-note",
    );
  });
});

describe("noteReadonlyPath", () => {
  it("never includes the note slug (the edit key)", () => {
    expect(noteReadonlyPath("abc123")).toBe("/r/abc123");
  });
});
