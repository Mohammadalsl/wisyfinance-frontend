import { normalizeApprovedPlatforms, type ApprovedPlatform } from "@/app/trader/_lib/approvedPlatformUi";

const PROXY_PATH = "/api/trader/approved-platforms";

/**
 * Loads approved platforms via same-origin proxy (CORS-safe, optional Bearer).
 * Never throws; returns [] on failure or non-OK response.
 */
export async function fetchApprovedPlatformsCatalog(
  accessToken?: string | null
): Promise<ApprovedPlatform[]> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (accessToken?.trim()) {
    headers.Authorization = `Bearer ${accessToken.trim()}`;
  }
  try {
    const res = await fetch(PROXY_PATH, {
      method: "GET",
      headers,
      cache: "no-store",
    });
    if (!res.ok) return [];
    const raw: unknown = await res.json();
    return normalizeApprovedPlatforms(raw);
  } catch {
    return [];
  }
}
