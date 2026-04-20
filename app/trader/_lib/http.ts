import { API_BASE_URL } from "@/app/_lib/api";
import {
  devTerminalLog,
  isDevTerminalLogEnabled,
  parseInitBody,
  sanitizeForLogsPath,
  shouldLogKeyApiPath,
} from "@/app/_lib/devlog";
import { refreshAccessWithFallbacks } from "@/app/_lib/refreshAccess";
import { getTraderRefreshToken, clearTraderTokens, setTraderTokens } from "./auth";

async function parseBody(res: Response) {
  const contentType = res.headers.get("content-type") || "";
  try {
    if (contentType.includes("application/json")) return await res.json();
    return await res.text();
  } catch {
    return null;
  }
}

export async function authenticatedFetch(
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

  if (res.status === 401 && !_retried) {
    const refreshToken = getTraderRefreshToken();
    if (refreshToken) {
      const refreshed = await refreshAccessWithFallbacks(refreshToken);
      if (refreshed?.access) {
        setTraderTokens(refreshed.access, refreshed.refresh);
        return authenticatedFetch(path, refreshed.access, options, true);
      }
    }
    clearTraderTokens();
    const err: any = new Error("غير مصرح");
    err.status = 401;
    throw err;
  }

  if (res.status === 401) {
    clearTraderTokens();
    const err: any = new Error("غير مصرح");
    err.status = 401;
    throw err;
  }

  const data = await parseBody(res);

  if (log) {
    devTerminalLog("API", "Response", {
      method,
      url,
      path,
      status: res.status,
      data: sanitizeForLogsPath(path, data),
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
