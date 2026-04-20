import { API_BASE_URL } from "@/app/_lib/api";
import { getRefreshAttemptPaths } from "@/app/_lib/paths";

export type RefreshResult = { access: string; refresh?: string };

/**
 * POST {"refresh": token} to contract refresh paths.
 * On 404, tries next path. On other failures, stops (caller should clear session).
 */
export async function refreshAccessWithFallbacks(
  refreshToken: string
): Promise<RefreshResult | null> {
  const paths = getRefreshAttemptPaths();
  if (!paths.length || !refreshToken) return null;

  for (const path of paths) {
    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      if (res.status === 404) continue;

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.access) return null;

      return {
        access: String(data.access),
        refresh: data.refresh != null ? String(data.refresh) : undefined,
      };
    } catch {
      return null;
    }
  }

  return null;
}
