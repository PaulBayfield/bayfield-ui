// Talking to the app's server.
//  - Web: same origin, with the session cookie (Vite proxies /api in development).
//  - Desktop app: the server it was connected to, with a personal API key (setApiConnection).

export class ApiError extends Error {
  status: number;
  /** The server's error code, when it sends one. */
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Fired on `window` when an API call answers 401: the session ended (expired, signed out elsewhere). */
export const SIGNED_OUT_EVENT = "bayfield:signed-out";

/** Where the API is and how to authenticate; null on the web (same origin, cookie). */
let connection: { url: string; key: string } | null = null;

/** A desktop app (Tauri) talks to a remote server with an API key; null: back to the same origin. */
export function setApiConnection(c: { url: string; key: string } | null) {
  connection = c ? { url: c.url.replace(/\/+$/, ""), key: c.key } : null;
}

/** Query parameters added to every request (a public link's token); null for none. */
let extraParams: Record<string, string> | null = null;

export function setApiParams(params: Record<string, string> | null) {
  extraParams = params;
}

function withParams(path: string): string {
  if (!extraParams) return path;
  const q = new URLSearchParams(extraParams).toString();
  return `${path}${path.includes("?") ? "&" : "?"}${q}`;
}

/** The server's address: the connected one, else this page's origin. */
export const serverUrl = () => connection?.url ?? location.origin;

/** Status 0: the server couldn't be reached. `body` is sent as JSON, `form` as multipart (uploads). */
export async function api<T>(path: string, init?: { method?: string; body?: unknown; form?: FormData; headers?: Record<string, string> }): Promise<T> {
  const headers: Record<string, string> = { ...init?.headers };
  if (init?.body !== undefined) headers["Content-Type"] = "application/json";
  if (connection) headers.Authorization = `Bearer ${connection.key}`;
  let res: Response;
  try {
    res = await fetch(`${connection?.url ?? ""}/api${withParams(path)}`, {
      method: init?.method ?? (init?.body !== undefined || init?.form ? "POST" : "GET"),
      headers,
      body: init?.form ?? (init?.body !== undefined ? JSON.stringify(init.body) : undefined),
      credentials: connection ? "omit" : "same-origin",
    });
  } catch {
    throw new ApiError(0, "Can't reach the server");
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    if (res.status === 401 && !path.startsWith("/auth/")) window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    throw new ApiError(res.status, data?.error ?? data?.message ?? data?.code ?? `Request failed (${res.status})`, data?.code);
  }
  if (res.status === 204) return undefined as T;
  return ((res.headers.get("content-type") ?? "").includes("json") ? res.json() : res.text()) as Promise<T>;
}

// --- What every bayfield.dev server answers ---

/** The signed-in user (GET /auth/me); apps extend it with their own fields. */
export interface ShellUser {
  id: string;
  name: string;
  email: string | null;
  role?: string;
  /** A picture for the account menu. */
  avatar?: string | null;
}

/** GET /auth/config: how to sign in. */
export interface AuthConfig {
  oidc: { name: string } | null;
  /** Local development sign-in (DEV_LOGIN_USER). */
  dev: boolean;
}

/** GET /app/updates: whether a newer release is out on GitHub. */
export interface UpdateStatus {
  current: string;
  latest: { version: string; url: string; publishedAt: string | null } | null;
  available: boolean;
  releasesUrl: string;
  checkedAt: string | null;
  /** UPDATE_CHECK=false on the server. */
  disabled?: boolean;
  error?: string;
}

/** GET /app/sessions. */
export interface Session {
  /** Whether this session may sign that one out (a new one can't sign out older ones). */
  revocable: boolean;
  id: string;
  method: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastSeenAt: string;
  current: boolean;
}
