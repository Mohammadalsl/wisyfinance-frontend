/**
 * Trader `/api/v1/trader/me/` profile fields used for display and name edit rules.
 */
export type TraderMeProfile = {
  first_name?: string;
  last_name?: string;
  name?: string;
  wallet_number?: string | number | null;
  name_verified_by_nafath?: boolean;
  profile_source?: string;
  nafath_verified?: boolean;
  [key: string]: unknown;
};

/** Authoritative name is from Nafath; manual edits are disabled in UI. */
export function isTraderNameVerifiedByNafath(p: TraderMeProfile | null | undefined): boolean {
  if (!p || typeof p !== "object") return false;
  if (p.name_verified_by_nafath === true) return true;
  if (p.nafath_verified === true) return true;
  return false;
}

export function traderDisplayFullName(p: TraderMeProfile | null | undefined): string {
  if (!p) return "—";
  const f = p.first_name != null ? String(p.first_name).trim() : "";
  const l = p.last_name != null ? String(p.last_name).trim() : "";
  if (f && l) return `${f} ${l}`;
  if (f) return f;
  if (p.name != null && String(p.name).trim()) return String(p.name).trim();
  return "—";
}

export function traderDisplayFirstName(p: TraderMeProfile | null | undefined, fallback = "مستخدم"): string {
  if (!p) return fallback;
  const f = p.first_name != null ? String(p.first_name).trim() : "";
  if (f) return f;
  const full = p.name != null ? String(p.name).trim() : "";
  if (full) return full.split(/\s+/)[0] || fallback;
  return fallback;
}

export function formatTraderWalletNumber(w: unknown): string {
  if (w == null) return "—";
  const s = String(w).trim();
  return s || "—";
}

function numFromProfileFields(
  o: Record<string, unknown> | null,
  keys: string[]
): number | null {
  if (!o) return null;
  for (const k of keys) {
    const v = o[k];
    if (v == null) continue;
    const n = typeof v === "string" ? parseFloat(v) : Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

/** Optional limits from profile/dashboard — no fabricated fallbacks for production. */
export function traderCreditDisplay(p: TraderMeProfile | null | undefined): {
  available: number | null;
  total: number | null;
} {
  const o = p && typeof p === "object" ? (p as Record<string, unknown>) : null;
  const total = numFromProfileFields(o, [
    "credit_limit",
    "funding_limit",
    "total_credit_limit",
    "credit_total",
  ]);
  const used = numFromProfileFields(o, ["used_credit", "used_limit", "credit_used", "utilized_credit"]);
  if (total != null && used != null) {
    return { available: Math.max(0, total - used), total };
  }
  if (total != null) return { available: total, total };
  return { available: null, total: null };
}
