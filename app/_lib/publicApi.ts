import { API_BASE_URL } from "@/app/_lib/api";
import { isDev } from "@/app/_lib/runtime";

/**
 * Prefer backend absolute URL.
 * Development: on network failure only, fall back to local Next route.
 * Production: backend only — never calls local mock routes.
 */
export async function fetchPublicJson<T>(
  backendPath: string,
  localFallbackPath: string
): Promise<{ data: T | null; usedFallback: boolean; ok: boolean }> {
  const backendUrl = `${API_BASE_URL}${backendPath.startsWith("/") ? backendPath : `/${backendPath}`}`;

  if (!isDev) {
    try {
      const res = await fetch(backendUrl, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as T;
        return { data, usedFallback: false, ok: true };
      }
      return { data: null, usedFallback: false, ok: false };
    } catch {
      return { data: null, usedFallback: false, ok: false };
    }
  }

  try {
    const res = await fetch(backendUrl, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as T;
      return { data, usedFallback: false, ok: true };
    }
    return { data: null, usedFallback: false, ok: false };
  } catch {
    try {
      const local = await fetch(localFallbackPath, { cache: "no-store" });
      if (local.ok) {
        return { data: (await local.json()) as T, usedFallback: true, ok: true };
      }
    } catch {
      /* ignore */
    }
    return { data: null, usedFallback: false, ok: false };
  }
}
