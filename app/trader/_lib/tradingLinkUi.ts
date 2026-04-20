/**
 * Normalizes trading-link rows from GET /api/v1/trader/trading-link/
 * (platform may be FK id, platform_id, or nested object).
 */

export type TradingLinkLike = {
  platform_id?: string | number | null;
  platform_name?: string | null;
  status?: string | null;
  platform?: string | number | { id?: string | number; name?: string } | null;
  id?: string | number | null;
  [key: string]: unknown;
};

export function tradingLinkPlatformId(link: TradingLinkLike): string {
  const direct = link.platform_id;
  if (direct != null && String(direct).trim() !== "") {
    return String(direct).trim();
  }
  const plat = link.platform;
  if (plat == null) return "";
  if (typeof plat === "number" && Number.isFinite(plat)) return String(Math.trunc(plat));
  if (typeof plat === "string") {
    const t = plat.trim();
    return t;
  }
  if (typeof plat === "object" && plat !== null && "id" in plat && plat.id != null) {
    const id = (plat as { id: string | number }).id;
    if (String(id).trim() !== "") return String(id).trim();
  }
  return "";
}

export function isTradingLinkStatusConnected(status?: string | null): boolean {
  return String(status ?? "").toUpperCase().trim() === "CONNECTED";
}

/** DRF may return a bare array or { results: [...] }. */
export function normalizeTraderTradingLinkList(data: unknown): TradingLinkLike[] {
  if (Array.isArray(data)) return data as TradingLinkLike[];
  if (data && typeof data === "object" && Array.isArray((data as { results?: unknown }).results)) {
    return (data as { results: TradingLinkLike[] }).results;
  }
  return [];
}
