const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { managementToken?: string; accessToken?: string } = {},
): Promise<T> {
  const { managementToken, accessToken, ...init } = options;
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (managementToken) headers.set("X-Management-Token", managementToken);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }));
    throw new ApiError(res.status, body.detail ?? "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface Note {
  id: string;
  slug: string;
  title: string;
  is_read_only: boolean;
  is_password_protected: boolean;
  expires_at: string | null;
  burn_after_reading: boolean;
  burn_status: string;
  created_at: string;
  updated_at: string;
  content?: string | null;
}

export interface NoteCreateResponse {
  note: Note;
  management_token: string;
  url: string;
}

export const api = {
  health: () => request<{ status: string }>("/api/health"),

  createNote: (data: { custom_slug?: string; title?: string }) =>
    request<NoteCreateResponse>("/api/notes", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  checkAvailability: (slug: string) =>
    request<{
      slug: string;
      available: boolean;
      reason: "reserved" | "taken" | "invalid" | null;
      message: string | null;
    }>(`/api/notes/${encodeURIComponent(slug)}/availability`),

  getNote: (
    slug: string,
    tokens?: { managementToken?: string; accessToken?: string; readonlyToken?: string },
  ) => {
    const params = new URLSearchParams();
    if (tokens?.readonlyToken) {
      params.set("readonly_token", tokens.readonlyToken);
    }
    const qs = params.toString();
    return request<Note>(
      `/api/notes/${encodeURIComponent(slug)}${qs ? `?${qs}` : ""}`,
      tokens ?? {},
    );
  },

  updateNote: (
    slug: string,
    data: { title?: string },
    managementToken?: string,
  ) =>
    request<Note>(`/api/notes/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
      managementToken,
    }),

  unlockNote: (slug: string, password: string) =>
    request<{ access_token: string; permission: string }>(
      `/api/notes/${encodeURIComponent(slug)}/unlock`,
      { method: "POST", body: JSON.stringify({ password }) },
    ),

  setPassword: (slug: string, password: string, managementToken: string) =>
    request<void>(`/api/notes/${encodeURIComponent(slug)}/password`, {
      method: "PUT",
      body: JSON.stringify({ password }),
      managementToken,
    }),

  removePassword: (slug: string, managementToken: string) =>
    request<void>(`/api/notes/${encodeURIComponent(slug)}/password`, {
      method: "DELETE",
      managementToken,
    }),

  updatePermissions: (slug: string, is_read_only: boolean, managementToken: string) =>
    request<Note>(`/api/notes/${encodeURIComponent(slug)}/permissions`, {
      method: "PUT",
      body: JSON.stringify({ is_read_only }),
      managementToken,
    }),

  updateExpiration: (
    slug: string,
    expires_at: string | null,
    managementToken: string,
  ) =>
    request<Note>(`/api/notes/${encodeURIComponent(slug)}/expiration`, {
      method: "PUT",
      body: JSON.stringify({ expires_at }),
      managementToken,
    }),

  updateBurn: (slug: string, enabled: boolean, managementToken: string) =>
    request<Note>(`/api/notes/${encodeURIComponent(slug)}/burn-after-reading`, {
      method: "PUT",
      body: JSON.stringify({ enabled }),
      managementToken,
    }),

  deleteNote: (slug: string, managementToken: string) =>
    request<void>(`/api/notes/${encodeURIComponent(slug)}`, {
      method: "DELETE",
      managementToken,
    }),

  readonlyLink: (slug: string, managementToken: string) =>
    request<{ url: string; token: string }>(
      `/api/notes/${encodeURIComponent(slug)}/readonly-link`,
      { method: "POST", managementToken },
    ),

  listVersions: (slug: string, tokens?: { managementToken?: string; accessToken?: string }) =>
    request<{ versions: Version[] }>(
      `/api/notes/${encodeURIComponent(slug)}/versions`,
      tokens ?? {},
    ),

  restoreVersion: (slug: string, versionId: string, managementToken: string) =>
    request<Version>(
      `/api/notes/${encodeURIComponent(slug)}/versions/${versionId}/restore`,
      { method: "POST", managementToken },
    ),
};

export interface Version {
  id: string;
  version_number: number;
  title: string;
  content: string;
  created_at: string;
  created_by_session: string | null;
}
