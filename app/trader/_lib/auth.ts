/**
 * Access tokens: localStorage (see docs/frontend-session-security.md for XSS tradeoffs).
 * Refresh tokens: sessionStorage only, with one-time migration from legacy localStorage.
 */

import { refreshAccessWithFallbacks } from "@/app/_lib/refreshAccess";
import { getRefreshAttemptPaths } from "@/app/_lib/paths";

const TRADER_ACCESS = "trader_access";
const TRADER_REFRESH = "trader_refresh";

export function getTraderToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TRADER_ACCESS);
}

export function getTraderRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  const fromSession = sessionStorage.getItem(TRADER_REFRESH);
  if (fromSession) {
    localStorage.removeItem(TRADER_REFRESH);
    return fromSession;
  }
  const legacy = localStorage.getItem(TRADER_REFRESH);
  if (legacy) {
    sessionStorage.setItem(TRADER_REFRESH, legacy);
    localStorage.removeItem(TRADER_REFRESH);
    return legacy;
  }
  return null;
}

export function clearTraderTokens(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TRADER_ACCESS);
  sessionStorage.removeItem(TRADER_REFRESH);
  localStorage.removeItem(TRADER_REFRESH);
}

export function setTraderTokens(access: string, refresh?: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TRADER_ACCESS, access);
  if (refresh) {
    sessionStorage.setItem(TRADER_REFRESH, refresh);
    localStorage.removeItem(TRADER_REFRESH);
  }
}

export async function refreshTraderToken(): Promise<string | null> {
  if (getRefreshAttemptPaths().length === 0) {
    clearTraderTokens();
    return null;
  }

  const refreshToken = getTraderRefreshToken();
  if (!refreshToken) return null;

  const result = await refreshAccessWithFallbacks(refreshToken);
  if (!result?.access) {
    clearTraderTokens();
    return null;
  }

  setTraderTokens(result.access, result.refresh);
  return result.access;
}
