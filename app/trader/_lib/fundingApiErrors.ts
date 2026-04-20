import {
  formatAuthErrorPayload,
  isUserVisibleFieldErrorKey,
} from "@/app/_lib/formatAuthError";

export {
  FUNDING_INSTALLMENTS_COUNT_MIN,
  FUNDING_INSTALLMENTS_COUNT_MAX,
  fundingInstallmentsCountOptions,
} from "@/app/_lib/fundingFinance";

/** DRF-style field arrays on error responses → single string per field */
export function extractApiFieldErrors(data: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!data || typeof data !== "object" || Array.isArray(data)) return out;
  for (const [key, val] of Object.entries(data as Record<string, unknown>)) {
    if (key === "detail" || key === "message" || key === "non_field_errors") continue;
    if (!isUserVisibleFieldErrorKey(key)) continue;
    if (Array.isArray(val)) {
      const msgs = val.map((x) => String(x)).filter(Boolean);
      if (msgs.length) out[key] = msgs.join(" ");
    } else if (val != null && typeof val !== "object" && String(val).trim()) {
      out[key] = String(val).trim();
    }
  }
  return out;
}

export function fundingRequestErrorMessage(data: unknown, fallback: string): string {
  return formatAuthErrorPayload(data, fallback);
}
