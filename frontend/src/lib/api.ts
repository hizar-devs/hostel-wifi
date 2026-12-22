// Browser-side API client. All calls go to /api/v1/* on the same origin (proxied to Flask),
// so the session cookie is HttpOnly and never readable from JavaScript.

import { ApiError } from "@/lib/apiError";

export { ApiError };

export interface ApiResult<T> {
  data: T;
  meta?: { total?: number };
  message?: string;
}

// CSRF token issued at sign-in; sent on every change request.
let csrfToken: string | null = null;
export function setCsrfToken(token: string | null) {
  csrfToken = token;
}

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Do not redirect to /login on 401 (used for login and session checks). */
  quiet?: boolean;
}

export async function api<T = unknown>(path: string, options: Options = {}): Promise<ApiResult<T>> {
  const method = options.method ?? "GET";
  if (process.env.NEXT_PUBLIC_DEMO === "1") {
    // Browser-only demo build: no server exists, so a built-in sample-data backend answers.
    const { demoRequest } = await import("@/lib/demo/server");
    return (await demoRequest(method, path, options.body)) as ApiResult<T>;
  }
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET" && csrfToken) headers["X-CSRF-Token"] = csrfToken;

  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers,
      credentials: "same-origin",
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check that the backend is running.", 0);
  }

  let json: {
    data?: T;
    meta?: { total?: number };
    message?: string;
    error?: { message?: string; details?: { fields?: Record<string, string> } };
  } = {};
  try {
    json = await response.json();
  } catch {
    // Non-JSON body (e.g. proxy error page).
  }

  if (!response.ok) {
    if (response.status === 401 && !options.quiet && typeof window !== "undefined") {
      // Hard redirect on purpose: drops all in-memory state when the session has ended.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/login";
    }
    throw new ApiError(
      json.error?.message ?? `Request failed (${response.status}).`,
      response.status,
      json.error?.details?.fields ?? {}
    );
  }
  return { data: json.data as T, meta: json.meta, message: json.message };
}
