/**
 * Central flags for environment / dev-only behavior.
 * Production builds: NODE_ENV === "production" → all dev bypass / dev UI / dev logging are OFF
 * regardless of NEXT_PUBLIC_* (never set those to "true" in production deploy env or builds).
 *
 * Token storage model: docs/frontend-session-security.md
 */
export const isProductionBuild = process.env.NODE_ENV === "production";

export const isDev = process.env.NODE_ENV === "development";

export const devBypassEnabled =
  !isProductionBuild &&
  isDev &&
  process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH === "true";

export const devLogEnabled =
  !isProductionBuild &&
  isDev &&
  process.env.NEXT_PUBLIC_DEBUG_TERMINAL_LOG === "true";

/**
 * Opt-in developer chrome only: top banners, OTP lab button, visible WIP copy.
 * Staging/local "production-like" runs: leave unset or false. Requires NODE_ENV=development.
 * (Aliases: NEXT_PUBLIC_DEV_MODE / NEXT_PUBLIC_SHOW_DEV_TOOLS — same semantics.)
 */
export const devToolsUiEnabled =
  !isProductionBuild &&
  isDev &&
  (process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS === "true" ||
    process.env.NEXT_PUBLIC_DEV_MODE === "true" ||
    process.env.NEXT_PUBLIC_SHOW_DEV_TOOLS === "true");
