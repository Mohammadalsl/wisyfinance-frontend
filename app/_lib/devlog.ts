import { getPublicApiBaseUrl } from "@/app/_lib/apiBaseUrl";
import { devLogEnabled } from "@/app/_lib/runtime";

const SENSITIVE_KEY =
  /(token|refresh|access|secret|signature|iban|password|authorization)/i;

/** Redact OTP in verify-otp API logs (OTP is printed separately via [DEV OTP]). */
const SENSITIVE_KEY_VERIFY_OTP = /(token|refresh|access|secret|signature|iban|password|authorization|otp)/i;

export function sanitizeForLogsPath(path: string, input: unknown): unknown {
  const p = path.split("?")[0];
  if (
    p.endsWith("/api/v1/trader/auth/verify-otp/") ||
    p.endsWith("/api/v1/partner/auth/verify-otp/")
  ) {
    if (input === null || input === undefined) return input;
    if (typeof input !== "object") return input;
    if (Array.isArray(input)) return input.map((x) => sanitizeForLogsPath(path, x));
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_KEY_VERIFY_OTP.test(k)) {
        out[k] = "***REDACTED***";
      } else if (v !== null && typeof v === "object") {
        out[k] = sanitizeForLogsPath(path, v) as object;
      } else {
        out[k] = v;
      }
    }
    return out;
  }
  return sanitizeForLogs(input);
}

/** Paths (suffix match) + method → log Request/Response in dev only. */
const KEY_LOG_RULES: { suffix: string; methods: string[] }[] = [
  { suffix: "/api/v1/trader/auth/register/", methods: ["POST"] },
  { suffix: "/api/v1/trader/auth/request-otp/", methods: ["POST"] },
  { suffix: "/api/v1/trader/auth/verify-otp/", methods: ["POST"] },
  { suffix: "/api/v1/partner/auth/login/", methods: ["POST"] },
  { suffix: "/api/v1/partner/auth/verify-otp/", methods: ["POST"] },
  { suffix: "/api/v1/trader/trading-link/connect/", methods: ["POST"] },
  { suffix: "/api/v1/trader/funding/requests/", methods: ["POST"] },
  { suffix: "/api/v1/partner/integration/generate/", methods: ["POST"] },
  { suffix: "/api/v1/partner/integration/rotate/", methods: ["POST"] },
];

export function isDevTerminalLogEnabled(): boolean {
  return typeof window !== "undefined" && devLogEnabled;
}

export function shouldLogKeyApiPath(path: string, method: string): boolean {
  const m = (method || "GET").toUpperCase();
  const p = (path.startsWith("/") ? path : `/${path}`).split("?")[0];
  return KEY_LOG_RULES.some(
    (r) => (p === r.suffix || p.endsWith(r.suffix)) && r.methods.includes(m)
  );
}

export function sanitizeForLogs(input: unknown): unknown {
  if (input === null || input === undefined) return input;
  if (typeof input !== "object") return input;
  if (Array.isArray(input)) return input.map((x) => sanitizeForLogs(x));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEY.test(k)) {
      out[k] = "***REDACTED***";
    } else if (v !== null && typeof v === "object") {
      out[k] = sanitizeForLogs(v) as object;
    } else {
      out[k] = v;
    }
  }
  return out;
}

/** generate/rotate: only safe fields; secrets stripped even if present. */
export function sanitizePartnerIntegrationResponse(data: unknown): unknown {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return sanitizeForLogs(data);
  }
  const d = data as Record<string, unknown>;
  return sanitizeForLogs({
    api_key_id: d.api_key_id,
    auth_type: d.auth_type,
    is_active: d.is_active,
    status: d.status,
  });
}

export function devTerminalLog(tag: string, message: string, data?: unknown): void {
  if (!isDevTerminalLogEnabled()) return;
  const body = {
    tag,
    message,
    data: data !== undefined ? sanitizeForLogs(data) : undefined,
  };
  void fetch("/api/devlog", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});
}

/**
 * Fetch with dev terminal logging for allowlisted paths only.
 * Response body is consumed via clone for logging; original body remains for caller.
 */
export async function loggedFetch(
  fullUrl: string,
  pathForRules: string,
  init?: RequestInit
): Promise<Response> {
  const method = (init?.method || "GET").toUpperCase();
  const log = isDevTerminalLogEnabled() && shouldLogKeyApiPath(pathForRules, method);

  let requestPayload: unknown;
  if (log && init?.body && typeof init.body === "string") {
    try {
      requestPayload = JSON.parse(init.body);
    } catch {
      requestPayload = "[non-JSON body]";
    }
  }

  if (log) {
    devTerminalLog("API", "Request", {
      method,
      url: fullUrl,
      path: pathForRules,
      body: sanitizeForLogsPath(pathForRules, requestPayload),
    });
  }

  const res = await fetch(fullUrl, init);

  if (log) {
    const p = pathForRules.split("?")[0];
    const integration =
      p.includes("/partner/integration/generate/") ||
      p.includes("/partner/integration/rotate/");
    const text = await res.clone().text();
    let parsed: unknown = text;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text.slice(0, 500);
    }
    const dataOut = integration
      ? sanitizePartnerIntegrationResponse(parsed)
      : sanitizeForLogsPath(pathForRules, parsed);
    devTerminalLog("API", "Response", {
      method,
      url: fullUrl,
      path: pathForRules,
      status: res.status,
      data: dataOut,
    });
  }

  return res;
}

/** After OTP request: pull dev OTP and print to terminal (dev + flag only). */
export async function fetchTraderDevOtpToTerminal(identifier: string): Promise<string | null> {
  if (process.env.NODE_ENV === "production") return null;
  if (!isDevTerminalLogEnabled() || !identifier.trim()) return null;
  try {
    const base = getPublicApiBaseUrl();
    const url = `${base}/api/v1/trader/auth/dev-last-otp/?identifier=${encodeURIComponent(identifier.trim())}`;
    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json().catch(() => null);
    const otp = data?.otp != null ? String(data.otp) : null;
    if (otp) {
      devTerminalLog(
        "DEV OTP",
        `[TRADER] identifier=${identifier.trim()} otp=${otp}`,
        { identifier: identifier.trim(), otp }
      );
      return otp;
    }
    devTerminalLog("DEV OTP", "[TRADER] dev-last-otp returned no otp", {
      status: res.status,
      detail: data && typeof data === "object" ? (data as any).detail : undefined,
    });
  } catch (e: any) {
    devTerminalLog("DEV OTP", "[TRADER] dev-last-otp request failed", {
      error: String(e?.message || e),
    });
  }
  return null;
}

export function logPartnerOtpNotAvailableFromApi(): void {
  if (!isDevTerminalLogEnabled()) return;
  devTerminalLog(
    "DEV OTP",
    "[PARTNER] OTP not available from API (use backend console / SMS provider)",
    {}
  );
}

export function parseInitBody(init?: RequestInit): unknown {
  if (!init?.body || typeof init.body !== "string") return undefined;
  try {
    return JSON.parse(init.body);
  } catch {
    return undefined;
  }
}
