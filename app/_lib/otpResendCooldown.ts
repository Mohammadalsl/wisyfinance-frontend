/**
 * Reads `cooldown_seconds` from backend resend responses (2xx or 429).
 * Never substitute a client-side default; return null if absent or invalid.
 */
export function readCooldownSeconds(data: unknown): number | null {
  if (data == null || typeof data !== "object" || Array.isArray(data)) return null;
  const raw = (data as { cooldown_seconds?: unknown }).cooldown_seconds;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const n = Math.max(0, Math.ceil(raw));
    return n > 0 ? n : null;
  }
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number(raw);
    if (Number.isFinite(n)) {
      const c = Math.max(0, Math.ceil(n));
      return c > 0 ? c : null;
    }
  }
  return null;
}
