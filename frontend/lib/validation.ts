import { isReservedSlug } from "@/lib/note-path";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateCustomSlug(slug: string): string | null {
  const s = slug.trim().toLowerCase();
  if (s.length < 3) return "At least 3 characters";
  if (s.length > 50) return "Maximum 50 characters";
  if (isReservedSlug(s)) return "This URL is reserved";
  if (s.startsWith("-") || s.endsWith("-") || s.includes("--")) {
    return "Invalid format";
  }
  if (!SLUG_PATTERN.test(s)) {
    return "Only lowercase letters, numbers, and hyphens";
  }
  return null;
}
