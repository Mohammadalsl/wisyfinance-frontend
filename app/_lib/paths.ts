export function withTrailingSlash(path: string) {
  if (!path) return "";
  if (path.startsWith("/api/v1/") || path.startsWith("/api/token/")) {
    return path.endsWith("/") ? path : `${path}/`;
  }
  return path;
}

/** Contract default: GET public config */
export const CONFIG_PATH = withTrailingSlash(
  process.env.NEXT_PUBLIC_CONFIG_PATH || "/api/v1/config/"
);

/** Contract default: GET market stats */
export const MARKET_STATS_PATH = withTrailingSlash(
  process.env.NEXT_PUBLIC_MARKET_STATS_PATH || "/api/v1/market-stats/"
);

/** POST contact form (anonymous: full body; logged-in trader: Bearer + subject/message only). */
export const CONTACT_SUBMIT_PATH = withTrailingSlash(
  process.env.NEXT_PUBLIC_CONTACT_PATH || "/api/v1/contact-us/"
);

export const REFRESH_PATH_PRIMARY = withTrailingSlash("/api/token/refresh/");

export const REFRESH_PATH_FALLBACKS = [
  withTrailingSlash("/api/v1/auth/refresh/"),
  withTrailingSlash("/api/v1/jwt/refresh/"),
];

const rawRefresh = process.env.NEXT_PUBLIC_REFRESH_PATH;

/** Empty string disables refresh attempts entirely. */
export const REFRESH_PATH =
  rawRefresh === "__DISABLED__" ? "" : rawRefresh ? withTrailingSlash(rawRefresh) : REFRESH_PATH_PRIMARY;

/**
 * Order: env override (or primary) first, then primary (if not duplicate), then fallbacks.
 * Used by client refresh — try each path until non-404 or exhausted.
 */
export function getRefreshAttemptPaths(): string[] {
  if (REFRESH_PATH === "") return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of [REFRESH_PATH, REFRESH_PATH_PRIMARY, ...REFRESH_PATH_FALLBACKS]) {
    if (!p || seen.has(p)) continue;
    seen.add(p);
    out.push(p);
  }
  return out;
}
