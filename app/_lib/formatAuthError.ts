/**
 * Safe DRF-style error → short user-facing string (no HTML, bounded length, no raw JSON dumps).
 */

/** Hard cap for any user-visible error string assembled here. */
export const MAX_USER_ERROR_LENGTH = 380;

const MAX_DETAIL_DEPTH = 5;

/**
 * Field names we may show inline (DRF validation). Unknown keys are ignored here so internal
 * API fields are not surfaced verbatim.
 */
export const USER_VISIBLE_FIELD_ERROR_KEYS = new Set<string>([
  "name",
  "email",
  "phone",
  "subject",
  "message",
  "first_name",
  "last_name",
  "national_id",
  "nationalId",
  "password",
  "identifier",
  "otp",
  "otp_channel",
  "amount",
  "platform_id",
  "reason",
  "installments_count",
  "contact_phone",
  "display_name",
  "official_email",
  "country",
  "primary_color_hex",
  "website_url",
  "business_type",
  "custom_business_type",
  "platform_description",
  "cr_number",
  "preferred_platform_id",
  "terms_accepted",
  "privacy_accepted",
  "sector",
  "wallet_number",
  "webhook_url",
  "ip_allowlist",
  "new_phone",
  "current_password",
  "full_name",
  "title",
  "body",
  "recipient_id",
  "recipient_type",
  "event",
  "channel",
  "external_account_ref",
  "deposit_iban",
  "beneficiary_name",
  "reference_code",
]);

export function isUserVisibleFieldErrorKey(key: string): boolean {
  return USER_VISIBLE_FIELD_ERROR_KEYS.has(key);
}

export function truncateUserMessage(text: string, max = MAX_USER_ERROR_LENGTH): string {
  const t = text.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, Math.max(0, max - 1))}…`;
}

function scalarFieldMessage(val: unknown): string | null {
  if (val == null) return null;
  if (Array.isArray(val)) {
    const msgs = val.filter((x) => x != null && typeof x !== "object").map((x) => String(x));
    const joined = msgs.join(", ").trim();
    return joined || null;
  }
  if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
    const s = String(val).trim();
    return s || null;
  }
  return null;
}

/**
 * Django/DRF-style { detail, field: ["msg"], non_field_errors } → one bounded line.
 * Does not JSON-serialize nested objects. Omits non-allowlisted field keys.
 */
export function formatAuthErrorPayload(
  data: unknown,
  fallback: string,
  depth = 0
): string {
  if (depth > MAX_DETAIL_DEPTH) return truncateUserMessage(fallback);
  if (data == null) return truncateUserMessage(fallback);

  if (typeof data === "string") {
    const t = data.trim();
    return t ? truncateUserMessage(t) : truncateUserMessage(fallback);
  }

  if (typeof data !== "object" || Array.isArray(data)) {
    return truncateUserMessage(fallback);
  }

  const d = data as Record<string, unknown>;

  if (typeof d.detail === "string" && d.detail.trim()) {
    return truncateUserMessage(d.detail.trim());
  }
  if (Array.isArray(d.detail) && d.detail.length) {
    const parts = d.detail
      .filter((x) => x != null && typeof x !== "object")
      .map((x) => String(x));
    const joined = parts.join(" ").trim();
    if (joined) return truncateUserMessage(joined);
  }
  if (d.detail != null && typeof d.detail === "object" && !Array.isArray(d.detail)) {
    return formatAuthErrorPayload(d.detail, fallback, depth + 1);
  }

  if (typeof d.message === "string" && d.message.trim()) {
    return truncateUserMessage(d.message.trim());
  }

  const lines: string[] = [];

  const nonField = d.non_field_errors;
  if (Array.isArray(nonField) && nonField.length) {
    const nf = nonField
      .filter((x) => x != null && typeof x !== "object")
      .map((x) => String(x))
      .join(", ")
      .trim();
    if (nf) lines.push(nf);
  }

  for (const [key, val] of Object.entries(d)) {
    if (key === "detail" || key === "message" || key === "non_field_errors") continue;
    if (!isUserVisibleFieldErrorKey(key)) continue;
    const msg = scalarFieldMessage(val);
    if (msg) lines.push(`${key}: ${msg}`);
  }

  if (lines.length) return truncateUserMessage(lines.join(" · "));
  return truncateUserMessage(fallback);
}

/**
 * General banner text only (detail / message / non_field_errors). Omit per-field keys so UIs that
 * render field errors separately are not duplicated.
 */
export function formatAuthErrorDetailOnly(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return truncateUserMessage(fallback);
  }
  const d = data as Record<string, unknown>;
  const slim: Record<string, unknown> = {};
  if ("detail" in d) slim.detail = d.detail;
  if ("message" in d) slim.message = d.message;
  if ("non_field_errors" in d) slim.non_field_errors = d.non_field_errors;
  if (Object.keys(slim).length === 0) return truncateUserMessage(fallback);
  return formatAuthErrorPayload(slim, fallback);
}
