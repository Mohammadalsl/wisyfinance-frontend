/**
 * Central API base URL resolution. Production never falls back to localhost.
 */

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * Public (browser) API origin. Required in production — set before `next build`.
 */
export function getPublicApiBaseUrl(): string {
  const v = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (process.env.NODE_ENV === "production") {
    if (!v) {
      throw new Error(
        "[config] NEXT_PUBLIC_API_BASE_URL is required in production. Set it in the environment used for `next build` and runtime; there is no localhost fallback."
      );
    }
    return stripTrailingSlash(v);
  }
  return v ? stripTrailingSlash(v) : "http://127.0.0.1:8000";
}

/**
 * Server-side calls to Django (Route Handlers, Server Components).
 * Prefer INTERNAL_API_BASE_URL when the API is only reachable from the Next server.
 * In production, INTERNAL_API_BASE_URL or NEXT_PUBLIC_API_BASE_URL must be set.
 */
export function getServerBackendBaseUrl(): string {
  const internal = process.env.INTERNAL_API_BASE_URL?.trim();
  const pub = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (process.env.NODE_ENV === "production") {
    const base = internal || pub;
    if (!base) {
      throw new Error(
        "[config] In production, set INTERNAL_API_BASE_URL (recommended for server-to-server) and/or NEXT_PUBLIC_API_BASE_URL so Next.js server routes can reach Django. No localhost fallback."
      );
    }
    return stripTrailingSlash(base);
  }
  return stripTrailingSlash(internal || pub || "http://127.0.0.1:8000");
}
