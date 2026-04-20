"use client";

import { API_BASE_URL } from "@/app/_lib/api";

type ApiError = Error & { status?: number; data?: unknown };
type JsonRecord = Record<string, unknown>;

function joinUrl(base: string, path: string) {
  if (!base.endsWith("/") && !path.startsWith("/")) return `${base}/${path}`;
  if (base.endsWith("/") && path.startsWith("/")) return `${base}${path.slice(1)}`;
  return `${base}${path}`;
}

export function getBackofficeToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem("backoffice_access") ||
    localStorage.getItem("admin_access") ||
    localStorage.getItem("partner_access")
  );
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

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" ? (value as JsonRecord) : {};
}

export async function backofficeFetch<T = unknown>(path: string, options: RequestInit = {}) {
  const token = getBackofficeToken();
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(joinUrl(API_BASE_URL, path), { ...options, headers });
  const data = await parseBody(res);

  if (!res.ok) {
    const dataObj = asRecord(data);
    const err: ApiError = new Error(
      (("detail" in dataObj || "message" in dataObj)
        ? String(dataObj.detail || dataObj.message)
        : typeof data === "string" && data.trim()
        ? data
        : `Request failed (${res.status})`) || "Request failed"
    ) as ApiError;
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data as T;
}

export function rowsFromResponse(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  const o = asRecord(raw);
  if (Array.isArray(o.results)) return o.results;
  return [];
}
