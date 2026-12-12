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
  options: RequestInit & { accessToken?: string } = {},
): Promise<T> {
  const { accessToken, ...init } = options;
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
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
  created_at: string;
  updated_at: string;
  content?: string | null;
}

export interface ReadonlyNote {
  title: string;
  expires_at: string | null;
  updated_at: string;
}

export interface NoteCreateResponse {
  note: Note;
  url: string;
}

export const api = {
  health: () => request<{ status: string }>("/api/health"),

  createNote: (data: { custom_slug?: string; title?: string }) =>
    request<NoteCreateResponse>("/api/notes", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  checkAvailability: (slug: string, signal?: AbortSignal) =>
    request<{
      slug: string;
      available: boolean;
      reason: "reserved" | "taken" | "invalid" | null;
      message: string | null;
    }>(`/api/notes/${encodeURIComponent(slug)}/availability`, { signal }),

  getNote: (
    slug: string,
    tokens?: { accessToken?: string; readonlyToken?: string },
  ) => {
    const params = new URLSearchParams();
    if (tokens?.readonlyToken) {
      params.set("readonly_token", tokens.readonlyToken);
    }
    const qs = params.toString();
    return request<Note>(
      `/api/notes/${encodeURIComponent(slug)}${qs ? `?${qs}` : ""}`,
      { accessToken: tokens?.accessToken },
    );
  },

  updateNote: (slug: string, data: { title?: string }, accessToken?: string) =>
    request<Note>(`/api/notes/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
      accessToken,
    }),

  unlockNote: (slug: string, password: string) =>
    request<{ access_token: string; permission: string; expires_at: string }>(
      `/api/notes/${encodeURIComponent(slug)}/unlock`,
      { method: "POST", body: JSON.stringify({ password }) },
    ),

  setPassword: (slug: string, password: string, accessToken?: string) =>
    request<void>(`/api/notes/${encodeURIComponent(slug)}/password`, {
      method: "PUT",
      body: JSON.stringify({ password }),
      accessToken,
    }),

  removePassword: (slug: string, password: string) =>
    request<void>(`/api/notes/${encodeURIComponent(slug)}/password`, {
      method: "DELETE",
      body: JSON.stringify({ password }),
    }),

  updatePermissions: (slug: string, is_read_only: boolean, accessToken?: string) =>
    request<Note>(`/api/notes/${encodeURIComponent(slug)}/permissions`, {
      method: "PUT",
      body: JSON.stringify({ is_read_only }),
      accessToken,
    }),

  updateExpiration: (slug: string, expires_at: string | null, accessToken?: string) =>
    request<Note>(`/api/notes/${encodeURIComponent(slug)}/expiration`, {
      method: "PUT",
      body: JSON.stringify({ expires_at }),
      accessToken,
    }),

  deleteNote: (slug: string, accessToken?: string) =>
    request<void>(`/api/notes/${encodeURIComponent(slug)}`, {
      method: "DELETE",
      accessToken,
    }),

  getReadonlyNote: (token: string) =>
    request<ReadonlyNote>(`/api/view/${encodeURIComponent(token)}`),

  readonlyLink: (slug: string, accessToken?: string) =>
    request<{ url: string; token: string }>(
      `/api/notes/${encodeURIComponent(slug)}/readonly-link`,
      { method: "POST", accessToken },
    ),
};
