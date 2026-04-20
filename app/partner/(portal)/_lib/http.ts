/**
 * Access tokens: localStorage. Refresh tokens: sessionStorage (see docs/frontend-session-security.md).
 */

import { API_BASE_URL } from "@/app/_lib/api";
import {
  devTerminalLog,
  isDevTerminalLogEnabled,
  parseInitBody,
  sanitizeForLogsPath,
  sanitizePartnerIntegrationResponse,
  shouldLogKeyApiPath,
} from "@/app/_lib/devlog";
import { refreshAccessWithFallbacks } from "@/app/_lib/refreshAccess";
import { getRefreshAttemptPaths } from "@/app/_lib/paths";

const PARTNER_ACCESS = "partner_access";
const PARTNER_REFRESH = "partner_refresh";

export function getPartnerAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(PARTNER_ACCESS);
}

export function getPartnerRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  const fromSession = sessionStorage.getItem(PARTNER_REFRESH);
  if (fromSession) {
    localStorage.removeItem(PARTNER_REFRESH);
    return fromSession;
  }
  const legacy = localStorage.getItem(PARTNER_REFRESH);
  if (legacy) {
    sessionStorage.setItem(PARTNER_REFRESH, legacy);
    localStorage.removeItem(PARTNER_REFRESH);
    return legacy;
  }
  return null;
}

export function clearPartnerTokens(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(PARTNER_ACCESS);
  sessionStorage.removeItem(PARTNER_REFRESH);
  localStorage.removeItem(PARTNER_REFRESH);
}

export function setPartnerTokens(access: string, refresh?: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PARTNER_ACCESS, access);
  if (refresh) {
    sessionStorage.setItem(PARTNER_REFRESH, refresh);
    localStorage.removeItem(PARTNER_REFRESH);
  }
}

async function parseBody(res: Response) {
  const contentType = res.headers.get("content-type") || "";
  try {
    if (contentType.includes("application/json")) return await res.json();
    return await res.text();
  } catch {
    return null;
  }
}

export async function partnerAuthenticatedFetch(
  path: string,
  token: string,
  options: RequestInit = {},
  _retried = false
) {
  const url = `${API_BASE_URL}${path}`;
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  headers.set("Authorization", `Bearer ${token}`);

  const method = (options.method || "GET").toUpperCase();
  const log =
    isDevTerminalLogEnabled() && shouldLogKeyApiPath(path, method);
  const reqBody = parseInitBody(options);
  if (log) {
    devTerminalLog("API", "Request", {
      method,
      url,
      path,
      body: sanitizeForLogsPath(path, reqBody),
    });
  }

  const res = await fetch(url, { ...options, headers });

  if (res.status === 401 && !_retried && getRefreshAttemptPaths().length > 0) {
    const refreshToken = getPartnerRefreshToken();
    if (refreshToken) {
      const refreshed = await refreshAccessWithFallbacks(refreshToken);
      if (refreshed?.access) {
        setPartnerTokens(refreshed.access, refreshed.refresh);
        return partnerAuthenticatedFetch(path, refreshed.access, options, true);
      }
    }
    clearPartnerTokens();
    const err: any = new Error("غير مصرح");
    err.status = 401;
    throw err;
  }

  if (res.status === 401) {
    clearPartnerTokens();
    const err: any = new Error("غير مصرح");
    err.status = 401;
    throw err;
  }

  const data = await parseBody(res);

  if (log) {
    const integration =
      path.includes("/partner/integration/generate/") ||
      path.includes("/partner/integration/rotate/");
    const safe = integration
      ? sanitizePartnerIntegrationResponse(data)
      : sanitizeForLogsPath(path, data);
    devTerminalLog("API", "Response", {
      method,
      url,
      path,
      status: res.status,
      data: safe,
    });
  }

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && (data.detail || data.message)) ||
      (typeof data === "string" && data.trim()) ||
      `Request failed (${res.status})`;

    const err: any = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

/** Outcome of GET /api/v1/partner/integration/ for portal UIs that must not wipe state on transient errors. */
export type PartnerIntegrationLoadResult =
  | { ok: true; integration: unknown | null }
  | { ok: false; preservePrevious: true };

/**
 * Loads partner integration; on 404 returns ok + null. On other failures returns preservePrevious
 * so callers keep the last known integration (e.g. after PATCH /partner/me when integration hiccups).
 */
export async function loadPartnerIntegration(
  token: string
): Promise<PartnerIntegrationLoadResult> {
  try {
    const raw = await partnerAuthenticatedFetch("/api/v1/partner/integration/", token);
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      return { ok: true, integration: raw };
    }
    return { ok: true, integration: null };
  } catch (e: any) {
    if (e?.status === 404) return { ok: true, integration: null };
    return { ok: false, preservePrevious: true };
  }
}
