import {
  devTerminalLog,
  isDevTerminalLogEnabled,
  sanitizeForLogs,
  sanitizeForLogsPath,
  shouldLogKeyApiPath,
} from "@/app/_lib/devlog";
import { getPublicApiBaseUrl } from "@/app/_lib/apiBaseUrl";

export const API_BASE_URL = getPublicApiBaseUrl();

type ApiError = Error & { status?: number; data?: any };

function joinUrl(base: string, path: string) {
  if (!base.endsWith("/") && !path.startsWith("/")) return `${base}/${path}`;
  if (base.endsWith("/") && path.startsWith("/")) return `${base}${path.slice(1)}`;
  return `${base}${path}`;
}

export async function apiFetch<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const url = joinUrl(API_BASE_URL, path);

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const method = (options.method || "GET").toUpperCase();
  const log = isDevTerminalLogEnabled() && shouldLogKeyApiPath(path, method);

  let requestBody: unknown;
  if (log && options.body && typeof options.body === "string") {
    try {
      requestBody = JSON.parse(options.body);
    } catch {
      requestBody = undefined;
    }
    devTerminalLog("API", "Request", {
      method,
      url,
      path,
      body: sanitizeForLogsPath(path, requestBody),
    });
  }

  const res = await fetch(url, { ...options, headers });

  const contentType = res.headers.get("content-type") || "";
  let data: any = null;

  try {
    if (contentType.includes("application/json")) data = await res.json();
    else data = await res.text();
  } catch {
    data = null;
  }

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

    const err: ApiError = new Error(message) as ApiError;
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data as T;
}
