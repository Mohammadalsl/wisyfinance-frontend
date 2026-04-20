/**
 * Canonical supported exchange/market codes and Arabic-facing labels.
 * Internal values use codes; UI shows labels (تداول السعودية + English tickers where specified).
 */
export const SUPPORTED_MARKET_OPTIONS = [
  { code: "TADAWUL", labelAr: "تداول السعودية" },
  { code: "NYSE", labelAr: "NYSE" },
  { code: "NASDAQ", labelAr: "NASDAQ" },
  { code: "LSE", labelAr: "LSE" },
  { code: "HKEX", labelAr: "HKEX" },
] as const;

export type SupportedMarketCode = (typeof SUPPORTED_MARKET_OPTIONS)[number]["code"];

/** Display label for a stored/API code (or passthrough if unknown). */
export function marketLabelAr(code: string | undefined | null): string {
  if (code == null || String(code).trim() === "") return "—";
  const c = String(code).trim().toUpperCase();
  const row = SUPPORTED_MARKET_OPTIONS.find((m) => m.code === c);
  return row?.labelAr ?? String(code).trim();
}
