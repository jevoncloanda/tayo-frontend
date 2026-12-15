const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

/** A failed API response. Thrown by `apiFetch` so callers can branch on status. */
export class ApiError extends Error {
  readonly status: number;
  /** Optional machine-readable error code (e.g., resale_unavailable). */
  readonly code?: string;
  /** Per-field validation messages, sent by the backend on 400. */
  readonly details?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    details?: Record<string, string>,
    code?: string
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

/** Status of `err`, or undefined if it is not an ApiError. */
export function errorStatus(err: unknown): number | undefined {
  return isApiError(err) ? err.status : undefined;
}

type RequestOptions = Omit<RequestInit, "body"> & { body?: unknown };

/**
 * A single in-flight refresh, shared by every request that hits a 401 at the
 * same time. Without this, a page firing three parallel requests would trigger
 * three refreshes and the last two would race against a rotated token.
 */
let refreshInFlight: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  refreshInFlight ??= fetch(`${BASE_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null;
    });

  return refreshInFlight;
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const { body, headers, ...rest } = options;

  return fetch(`${BASE_URL}${path}`, {
    ...rest,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res = await send(path, options);

  // The access token is short-lived. On expiry, spend the refresh cookie once
  // and replay the request, so a stale token never surfaces as a login bounce.
  if (res.status === 401 && path !== "/auth/refresh" && path !== "/auth/login") {
    if (await refreshSession()) {
      res = await send(path, options);
    }
  }

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new ApiError(
      res.status,
      typeof payload.error === "string" ? payload.error : `Request failed (${res.status})`,
      typeof payload.details === "object" && payload.details !== null
        ? (payload.details as Record<string, string>)
        : undefined,
      typeof payload.code === "string" ? payload.code : undefined
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}
