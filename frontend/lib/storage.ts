const MGMT_PREFIX = "quickpad:mgmt:";
const RECENT_KEY = "quickpad:recent";
const SESSION_KEY = "quickpad:session";
const ACCESS_PREFIX = "quickpad:access:";

export function saveManagementToken(slug: string, token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(`${MGMT_PREFIX}${slug}`, token);
  addRecentNote(slug);
}

export function getManagementToken(slug: string): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(`${MGMT_PREFIX}${slug}`);
}

export function saveAccessToken(slug: string, token: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(`${ACCESS_PREFIX}${slug}`, token);
}

export function getAccessToken(slug: string): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(`${ACCESS_PREFIX}${slug}`);
}

export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "server";
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function addRecentNote(slug: string) {
  if (typeof window === "undefined") return;
  const raw = localStorage.getItem(RECENT_KEY);
  const list: string[] = raw ? JSON.parse(raw) : [];
  const next = [slug, ...list.filter((s) => s !== slug)].slice(0, 10);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}

export function getRecentNotes(): string[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(RECENT_KEY);
  return raw ? JSON.parse(raw) : [];
}

const DISPLAY_NAMES = [
  "Calm Panda", "Blue River", "Swift Cloud", "Quiet Oak", "Bright Leaf",
  "Soft Wave", "Clear Dawn", "Warm Mist", "Cool Fern", "Gentle Fox",
];

export function randomDisplayName(): string {
  return DISPLAY_NAMES[Math.floor(Math.random() * DISPLAY_NAMES.length)];
}

export function getDisplayName(): string {
  if (typeof window === "undefined") return "Guest";
  const key = "quickpad:display-name";
  let name = localStorage.getItem(key);
  if (!name) {
    name = randomDisplayName();
    localStorage.setItem(key, name);
  }
  return name;
}

export function setDisplayName(name: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("quickpad:display-name", name);
}
