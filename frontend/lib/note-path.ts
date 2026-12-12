export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "favicon.ico",
  "health",
  "login",
  "n",
  "new",
  "settings",
  "static",
  "ws",
]);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug.toLowerCase());
}

export function notePath(slug: string): string {
  return `/${slug}`;
}

export function noteUrl(slug: string, origin?: string): string {
  const path = notePath(slug);
  if (!origin) return path;
  return `${origin.replace(/\/$/, "")}${path}`;
}

/** Read-only links do not contain the slug, because the slug is the edit key. */
export function noteReadonlyPath(token: string): string {
  return `/r/${token}`;
}
