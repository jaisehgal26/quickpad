export const RESERVED_SLUGS = new Set([
  "about",
  "admin",
  "api",
  "contact",
  "favicon.ico",
  "health",
  "login",
  "n",
  "new",
  "privacy",
  "settings",
  "static",
  "terms",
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

export function noteReadonlyPath(slug: string, token: string): string {
  return `${notePath(slug)}?view=readonly&token=${token}`;
}
