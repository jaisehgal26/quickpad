import { describe, it, expect } from "vitest";
import { validateCustomSlug } from "@/lib/validation";

describe("validateCustomSlug", () => {
  it("rejects short slugs", () => {
    expect(validateCustomSlug("ab")).toBeTruthy();
  });

  it("accepts valid slugs", () => {
    expect(validateCustomSlug("my-note")).toBeNull();
  });

  it("rejects consecutive hyphens", () => {
    expect(validateCustomSlug("my--note")).toBeTruthy();
  });

  it("rejects reserved slugs", () => {
    expect(validateCustomSlug("about")).toBe("This URL is reserved");
    expect(validateCustomSlug("privacy")).toBe("This URL is reserved");
  });

  it("rejects invalid characters", () => {
    expect(validateCustomSlug("My_Note")).toBeTruthy();
  });
});
