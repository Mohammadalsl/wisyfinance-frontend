/**
 * Client limits aligned with expected backend `/api/v1/contact-us/` caps (adjust if API contract differs).
 */
export const CONTACT_FORM_LIMITS = {
  name: 150,
  email: 254,
  phone: 32,
  subject: 200,
  message: 10000,
} as const;

/** ~45s UX cooldown after a successful submit (not a substitute for API rate limits). */
export const CONTACT_SUBMIT_COOLDOWN_MS = 45_000;

/** Strip CR/LF for values that may feed email headers or From/Reply-To metadata (defense in depth). */
export function stripHeaderLikeNewlines(value: string): string {
  return value.replace(/\r\n|\r|\n/g, " ").replace(/ +/g, " ").trim();
}

/** Phone: remove CR/LF only (do not collapse spaces). */
export function stripPhoneControlChars(value: string): string {
  return value.replace(/\r\n|\r|\n/g, "").trim();
}

export function clampField(value: string, max: number): string {
  if (value.length <= max) return value;
  return value.slice(0, max);
}
