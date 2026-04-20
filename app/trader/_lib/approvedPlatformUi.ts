import {
  isTradingLinkStatusConnected,
  tradingLinkPlatformId,
  type TradingLinkLike,
} from "@/app/trader/_lib/tradingLinkUi";

/** Fields returned for approved platforms (trader-facing selection). */
export type ApprovedPlatform = {
  id: number;
  name?: string;
  display_name?: string | null;
  business_type?: string | null;
  platform_description?: string | null;
  primary_color_hex?: string | null;
  website_url?: string | null;
};

export const APPROVED_PLATFORMS_PATH = "/api/v1/platforms/approved/";

/** Shown when GET /api/v1/platforms/approved/ returns no rows (or failed load). */
export const APPROVED_PLATFORMS_EMPTY_MESSAGE_AR = "لا توجد منصات معتمدة متاحة حالياً";

function coerceApprovedPlatform(raw: unknown): ApprovedPlatform | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const idRaw = r.id;
  const id =
    typeof idRaw === "number" && Number.isFinite(idRaw)
      ? idRaw
      : parseInt(String(idRaw ?? ""), 10);
  if (!Number.isFinite(id)) return null;
  return {
    id,
    name: r.name != null ? String(r.name) : undefined,
    display_name: (r.display_name as string | null | undefined) ?? null,
    business_type: (r.business_type as string | null | undefined) ?? null,
    platform_description: (r.platform_description as string | null | undefined) ?? null,
    primary_color_hex: (r.primary_color_hex as string | null | undefined) ?? null,
    website_url: (r.website_url as string | null | undefined) ?? null,
  };
}

function rawListFromPayload(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const o = data as Record<string, unknown>;
  if (Array.isArray(o.results)) return o.results;
  if (Array.isArray(o.data)) return o.data;
  if (Array.isArray(o.platforms)) return o.platforms;
  if (Array.isArray(o.approved_platforms)) return o.approved_platforms;
  return [];
}

export function normalizeApprovedPlatforms(data: unknown): ApprovedPlatform[] {
  const list = rawListFromPayload(data);
  const out: ApprovedPlatform[] = [];
  for (const item of list) {
    const p = coerceApprovedPlatform(item);
    if (p) out.push(p);
  }
  if (out.length > 0) return out;
  const single = !Array.isArray(data) && data && typeof data === "object" ? coerceApprovedPlatform(data) : null;
  return single ? [single] : [];
}

export function platformOptionLabel(p: ApprovedPlatform): string {
  const d = p.display_name;
  if (d != null && String(d).trim()) return String(d).trim();
  if (p.name != null && String(p.name).trim()) return String(p.name).trim();
  return `Platform ${p.id}`;
}

/** Minimal trading-link shape for merging with approved catalog (funding platform pick). */
export type TradingLinkPlatformRef = TradingLinkLike;

/**
 * For funding: one entry per CONNECTED link, prefer approved catalog for
 * id / display_name / name / business_type / platform_description; fallback to link names.
 */
export function approvedPlatformsForConnectedLinks(
  links: TradingLinkPlatformRef[],
  approvedCatalog: ApprovedPlatform[]
): ApprovedPlatform[] {
  const catalogById = new Map(approvedCatalog.map((p) => [String(p.id), p]));
  const connected = links.filter((l) => isTradingLinkStatusConnected(l.status));
  const seen = new Set<string>();
  const out: ApprovedPlatform[] = [];
  for (const link of connected) {
    const id = tradingLinkPlatformId(link);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const cat = catalogById.get(id);
    if (cat) {
      out.push(cat);
      continue;
    }
    const platObj =
      link.platform != null && typeof link.platform === "object"
        ? (link.platform as { name?: string })
        : null;
    const nm = (link.platform_name || platObj?.name || "").trim();
    const numId = parseInt(id, 10);
    out.push({
      id: Number.isFinite(numId) ? numId : 0,
      name: nm || undefined,
      display_name: nm || undefined,
    });
  }
  out.sort((a, b) =>
    platformOptionLabel(a).localeCompare(platformOptionLabel(b), "ar", { sensitivity: "base" })
  );
  return out;
}

/** Single character for platform avatar / badge (from display label). */
export function platformCardInitial(p: ApprovedPlatform): string {
  const label = platformOptionLabel(p).trim();
  if (!label) return "?";
  return label.charAt(0).toUpperCase();
}

/** Title line: prefer display_name, then name. */
export function platformDisplayTitle(p: ApprovedPlatform): string {
  return platformOptionLabel(p);
}

/** Arabic labels aligned with partner registration business_type values. */
export function businessTypeLabel(raw?: string | null): string {
  const u = String(raw ?? "").toUpperCase().trim();
  const map: Record<string, string> = {
    CRYPTO: "كريبتو",
    FINTECH: "فنتك",
    PROPTECH: "تقنية عقارية",
    OTHER: "آخر",
  };
  if (map[u]) return map[u];
  const t = String(raw ?? "").trim();
  return t || "—";
}
