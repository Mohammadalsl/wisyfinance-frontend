"use client";

import { API_BASE_URL } from "@/app/_lib/api";

export type EmailTemplateSummary = {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  updated_at?: string;
};

export type EmailTemplateDetail = EmailTemplateSummary & {
  subject: string;
  html_content: string;
  text_content: string;
};

export type PreviewMode = "mobile" | "tablet" | "desktop";

export type OutreachRecipientType = "trader" | "partner";

type ApiError = Error & { status?: number; data?: unknown };
type JsonRecord = Record<string, unknown>;

function joinUrl(base: string, path: string) {
  if (!base.endsWith("/") && !path.startsWith("/")) return `${base}/${path}`;
  if (base.endsWith("/") && path.startsWith("/")) return `${base}${path.slice(1)}`;
  return `${base}${path}`;
}

function getBackofficeToken() {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem("backoffice_access") ||
    localStorage.getItem("admin_access") ||
    localStorage.getItem("partner_access")
  );
}

async function parseBody(res: Response) {
  const contentType = res.headers.get("content-type") || "";
  try {
    if (contentType.includes("application/json")) return await res.json();
    return await res.text();
  } catch {
    return null;
  }
}

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" ? (value as JsonRecord) : {};
}

async function emailStudioFetch<T = unknown>(path: string, options: RequestInit = {}) {
  const token = getBackofficeToken();
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(joinUrl(API_BASE_URL, path), {
    ...options,
    headers,
  });
  const data = await parseBody(res);

  if (!res.ok) {
    const dataObj = asRecord(data);
    const err: ApiError = new Error(
      (("detail" in dataObj || "message" in dataObj)
        ? String(dataObj.detail || dataObj.message)
        : typeof data === "string" && data.trim()
        ? data
        : `Request failed (${res.status})`) || "Request failed"
    ) as ApiError;
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data as T;
}

function normalizeTemplate(raw: unknown): EmailTemplateDetail {
  const value = asRecord(raw);
  return {
    id: String(value.id ?? value.pk ?? ""),
    name: String(value.name ?? value.template_name ?? ""),
    slug: String(value.slug ?? value.key ?? ""),
    is_active: Boolean(value.is_active ?? value.active ?? true),
    updated_at:
      typeof value.updated_at === "string"
        ? value.updated_at
        : typeof value.updatedAt === "string"
        ? value.updatedAt
        : typeof value.modified_at === "string"
        ? value.modified_at
        : undefined,
    subject: String(value.subject ?? ""),
    html_content: String(value.html_content ?? value.html ?? ""),
    text_content: String(value.text_content ?? value.text ?? ""),
  };
}

export async function listEmailTemplates() {
  const raw = await emailStudioFetch<unknown>("/api/v1/backoffice/emails/templates/");
  const rawObj = asRecord(raw);
  const rows = Array.isArray(raw)
    ? raw
    : Array.isArray(rawObj.results)
    ? rawObj.results
    : [];
  return rows.map((item) => normalizeTemplate(item));
}

export async function getEmailTemplate(id: string) {
  const raw = await emailStudioFetch<unknown>(`/api/v1/backoffice/emails/templates/${id}/`);
  return normalizeTemplate(raw);
}

export async function updateEmailTemplate(
  id: string,
  payload: Pick<EmailTemplateDetail, "subject" | "html_content" | "text_content">
) {
  const raw = await emailStudioFetch<unknown>(`/api/v1/backoffice/emails/templates/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return normalizeTemplate(raw);
}

export async function renderTemplatePreview(id: string, payload: {
  subject: string;
  html_content: string;
  text_content: string;
}) {
  const raw = await emailStudioFetch<unknown>(`/api/v1/backoffice/emails/templates/${id}/preview/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

  const data = asRecord(raw);
  const html = data.rendered_html || data.html || data.preview_html || payload.html_content;

  return {
    subject: String(data.subject ?? payload.subject ?? ""),
    html: String(html ?? ""),
  };
}

export async function sendTemplateTestEmail(
  id: string,
  payload: {
    to_email: string;
    subject: string;
    html_content: string;
    text_content: string;
  }
) {
  return emailStudioFetch(`/api/v1/backoffice/emails/templates/${id}/send-test/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function lookupOutreachRecipient(
  recipient_type: OutreachRecipientType,
  recipient_id: string
) {
  return emailStudioFetch<unknown>(
    `/api/v1/backoffice/emails/outreach/recipient/?recipient_type=${encodeURIComponent(
      recipient_type
    )}&recipient_id=${encodeURIComponent(recipient_id)}`
  );
}

export async function sendManualOutreachEmail(payload: {
  recipient_type: OutreachRecipientType;
  recipient_id: string;
  subject: string;
  message: string;
}) {
  return emailStudioFetch("/api/v1/backoffice/emails/outreach/send/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/**
 * Delivery visibility — wire to backend when ready.
 * Expected: GET /api/v1/backoffice/emails/delivery-logs/ (paginated array or { results: [...] }).
 */
export type EmailDeliveryLogRow = {
  id: string;
  template: string;
  recipient: string;
  status: string;
  attempts: number;
  opened: boolean;
  clicked: boolean;
  sent_at?: string;
};

function normalizeDeliveryLog(raw: unknown): EmailDeliveryLogRow {
  const v = asRecord(raw);
  const templateObj = asRecord(v.template);
  const templateLabel =
    (typeof v.template_name === "string" && v.template_name) ||
    (typeof v.template_slug === "string" && v.template_slug) ||
    (typeof templateObj.name === "string" && templateObj.name) ||
    (typeof templateObj.slug === "string" && templateObj.slug) ||
    String(v.template_id ?? v.template ?? "—");

  const recipient =
    (typeof v.recipient === "string" && v.recipient) ||
    (typeof v.recipient_email === "string" && v.recipient_email) ||
    (typeof v.to_email === "string" && v.to_email) ||
    (typeof v.to === "string" && v.to) ||
    "—";

  const status = String(v.status ?? v.delivery_status ?? v.state ?? "unknown");

  const attemptsRaw = v.attempts ?? v.attempt_count ?? v.retry_count;
  const attempts =
    typeof attemptsRaw === "number" && Number.isFinite(attemptsRaw)
      ? attemptsRaw
      : typeof attemptsRaw === "string"
      ? parseInt(attemptsRaw, 10) || 0
      : 0;

  const openCount =
    typeof v.open_count === "number" ? v.open_count : typeof v.opens === "number" ? v.opens : 0;
  const clickCount =
    typeof v.click_count === "number" ? v.click_count : typeof v.clicks === "number" ? v.clicks : 0;

  const opened =
    Boolean(v.opened ?? v.was_opened ?? v.is_opened ?? openCount > 0);
  const clicked =
    Boolean(v.clicked ?? v.was_clicked ?? v.is_clicked ?? clickCount > 0);

  const sentAt =
    typeof v.sent_at === "string"
      ? v.sent_at
      : typeof v.created_at === "string"
      ? v.created_at
      : typeof v.delivered_at === "string"
      ? v.delivered_at
      : undefined;

  return {
    id: String(v.id ?? v.pk ?? ""),
    template: templateLabel,
    recipient,
    status,
    attempts,
    opened,
    clicked,
    sent_at: sentAt,
  };
}

export type ListEmailDeliveryLogsResult = {
  logs: EmailDeliveryLogRow[];
  /** True when endpoint is missing or not implemented yet (404/501). */
  unavailable: boolean;
};

export async function listEmailDeliveryLogs(): Promise<ListEmailDeliveryLogsResult> {
  try {
    const raw = await emailStudioFetch<unknown>("/api/v1/backoffice/emails/delivery-logs/");
    const rawObj = asRecord(raw);
    const rows = Array.isArray(raw)
      ? raw
      : Array.isArray(rawObj.results)
      ? rawObj.results
      : [];
    return {
      logs: rows.map((item, idx) => {
        const row = normalizeDeliveryLog(item);
        return row.id ? row : { ...row, id: `pending-${idx}` };
      }),
      unavailable: false,
    };
  } catch (e: unknown) {
    const status = typeof e === "object" && e && "status" in e ? (e as { status?: number }).status : undefined;
    if (status === 404 || status === 501) {
      return { logs: [], unavailable: true };
    }
    throw e;
  }
}
