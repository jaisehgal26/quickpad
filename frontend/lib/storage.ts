const SESSION_KEY = "quickpad:session";
const ACCESS_PREFIX = "quickpad:access:";
const UNLOCK_DURATION_MS = 60 * 60 * 1000;

interface StoredAccessToken {
  token: string;
  expiresAt: number;
}

function parseStoredAccess(raw: string): StoredAccessToken | null {
  try {
    const data = JSON.parse(raw) as StoredAccessToken;
    if (typeof data.token !== "string" || typeof data.expiresAt !== "number") {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function saveAccessToken(slug: string, token: string, expiresAt?: string | number) {
  if (typeof window === "undefined") return;
  const expires =
    typeof expiresAt === "string"
      ? new Date(expiresAt).getTime()
      : typeof expiresAt === "number"
        ? expiresAt
        : Date.now() + UNLOCK_DURATION_MS;

  const payload: StoredAccessToken = { token, expiresAt: expires };
  sessionStorage.setItem(`${ACCESS_PREFIX}${slug}`, JSON.stringify(payload));
}

export function clearAccessToken(slug: string) {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(`${ACCESS_PREFIX}${slug}`);
}

export function getAccessToken(slug: string): string | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(`${ACCESS_PREFIX}${slug}`);
  if (!raw) return null;

  const stored = parseStoredAccess(raw);
  if (!stored) {
    sessionStorage.removeItem(`${ACCESS_PREFIX}${slug}`);
    return null;
  }

  if (Date.now() >= stored.expiresAt) {
    sessionStorage.removeItem(`${ACCESS_PREFIX}${slug}`);
    return null;
  }

  return stored.token;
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

export function clearNoteStorage(slug: string) {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(`${ACCESS_PREFIX}${slug}`);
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
