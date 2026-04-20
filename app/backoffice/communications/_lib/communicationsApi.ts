"use client";

import {
  backofficeFetch,
  rowsFromResponse,
} from "@/app/backoffice/_lib/backofficeHttp";

/**
 * Backoffice Communications & Activity API (expected backend contract).
 * Adjust paths here when backend is wired.
 */

export type RecipientType = "trader" | "partner";
export type Scope = "single" | "selected" | "all" | "filtered";
export type Channel = "in_app" | "email" | "sms";

export type RecipientSearchHit = {
  id: string;
  name: string;
  email?: string;
};

export type SegmentKey =
  | "approved"
  | "due_tomorrow"
  | "overdue"
  | "pending_partners"
  | "approved_partners";

export type CommunicationHistoryRow = {
  id: string;
  recipient_type: RecipientType;
  recipient_label: string;
  channels: Channel[];
  title: string;
  status: string;
  sent_at: string;
  sent_by_name: string;
  last_action?: string;
};

export type AuditRow = {
  id: string;
  actor_name: string;
  action_type: string;
  target: string;
  time: string;
  summary: string;
};

export type InternalNote = {
  id: string;
  body: string;
  author_name: string;
  created_at: string;
  entity_type: RecipientType;
  entity_id: string;
};

export type EntityCommSummary = {
  last_communication_title?: string;
  last_communication_at?: string;
  last_notification_title?: string;
  last_notification_at?: string;
  last_sent_by_name?: string;
  last_action_summary?: string;
};

type Json = Record<string, unknown>;

function asObj(v: unknown): Json {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {};
}

function normalizeHit(raw: unknown): RecipientSearchHit {
  const o = asObj(raw);
  return {
    id: String(o.id ?? o.pk ?? ""),
    name: String(o.name ?? o.full_name ?? o.display_name ?? "—"),
    email: typeof o.email === "string" ? o.email : undefined,
  };
}

function normalizeHistory(raw: unknown): CommunicationHistoryRow {
  const o = asObj(raw);
  const ch = o.channels ?? o.channel;
  const channels: Channel[] = Array.isArray(ch)
    ? ch.filter((c): c is Channel =>
        c === "in_app" || c === "email" || c === "sms"
      )
    : typeof ch === "string"
    ? [ch as Channel]
    : [];

  return {
    id: String(o.id ?? ""),
    recipient_type: o.recipient_type === "partner" ? "partner" : "trader",
    recipient_label: String(o.recipient_label ?? o.recipient ?? o.to_email ?? "—"),
    channels,
    title: String(o.title ?? o.subject ?? "—"),
    status: String(o.status ?? "unknown"),
    sent_at: String(o.sent_at ?? o.created_at ?? ""),
    sent_by_name: String(o.sent_by_name ?? o.created_by_name ?? o.actor_name ?? "—"),
    last_action: typeof o.last_action === "string" ? o.last_action : undefined,
  };
}

function normalizeAudit(raw: unknown): AuditRow {
  const o = asObj(raw);
  return {
    id: String(o.id ?? ""),
    actor_name: String(o.actor_name ?? o.user_name ?? "—"),
    action_type: String(o.action_type ?? o.action ?? "—"),
    target: String(o.target ?? o.object_ref ?? "—"),
    time: String(o.time ?? o.created_at ?? ""),
    summary: String(o.summary ?? o.description ?? "—"),
  };
}

function normalizeNote(raw: unknown): InternalNote {
  const o = asObj(raw);
  return {
    id: String(o.id ?? ""),
    body: String(o.body ?? o.text ?? ""),
    author_name: String(o.author_name ?? o.created_by_name ?? "—"),
    created_at: String(o.created_at ?? ""),
    entity_type: o.entity_type === "partner" ? "partner" : "trader",
    entity_id: String(o.entity_id ?? o.trader_id ?? o.partner_id ?? ""),
  };
}

export async function searchRecipients(
  recipientType: RecipientType,
  query: string
): Promise<RecipientSearchHit[]> {
  if (!query.trim()) return [];
  try {
    const q = encodeURIComponent(query.trim());
    const t = encodeURIComponent(recipientType);
    const raw = await backofficeFetch<unknown>(
      `/api/v1/backoffice/communications/recipients/search/?type=${t}&q=${q}`
    );
    return rowsFromResponse(raw).map(normalizeHit).filter((h) => h.id);
  } catch (e: unknown) {
    const st = typeof e === "object" && e && "status" in e ? (e as { status?: number }).status : undefined;
    if (st === 404 || st === 501) return [];
    throw e;
  }
}

export type SendCommunicationPayload = {
  recipient_type: RecipientType;
  scope: Scope;
  recipient_ids: string[];
  segment_keys: SegmentKey[];
  title: string;
  body: string;
  cta_text?: string;
  cta_url?: string;
  channels: Channel[];
  staff_display_name: string;
  staff_id?: string;
};

export async function sendCommunication(payload: SendCommunicationPayload) {
  return backofficeFetch<unknown>("/api/v1/backoffice/communications/send/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export type HistoryFilters = {
  recipient_type?: RecipientType | "";
  channel?: Channel | "";
  staff?: string;
  date_from?: string;
  date_to?: string;
  status?: string;
};

export async function listCommunicationHistory(
  filters: HistoryFilters
): Promise<{ rows: CommunicationHistoryRow[]; unavailable: boolean }> {
  try {
    const p = new URLSearchParams();
    if (filters.recipient_type) p.set("recipient_type", filters.recipient_type);
    if (filters.channel) p.set("channel", filters.channel);
    if (filters.staff) p.set("staff", filters.staff);
    if (filters.date_from) p.set("date_from", filters.date_from);
    if (filters.date_to) p.set("date_to", filters.date_to);
    if (filters.status) p.set("status", filters.status);
    const qs = p.toString();
    const raw = await backofficeFetch<unknown>(
      `/api/v1/backoffice/communications/history${qs ? `?${qs}` : ""}`
    );
    return { rows: rowsFromResponse(raw).map(normalizeHistory), unavailable: false };
  } catch (e: unknown) {
    const st = typeof e === "object" && e && "status" in e ? (e as { status?: number }).status : undefined;
    if (st === 404 || st === 501) return { rows: [], unavailable: true };
    throw e;
  }
}

export type AuditFilters = {
  actor?: string;
  action_type?: string;
  date_from?: string;
  date_to?: string;
  entity_type?: RecipientType;
  entity_id?: string;
};

export async function listAuditLog(
  filters: AuditFilters
): Promise<{ rows: AuditRow[]; unavailable: boolean }> {
  try {
    const p = new URLSearchParams();
    if (filters.actor) p.set("actor", filters.actor);
    if (filters.action_type) p.set("action_type", filters.action_type);
    if (filters.date_from) p.set("date_from", filters.date_from);
    if (filters.date_to) p.set("date_to", filters.date_to);
    if (filters.entity_type) p.set("entity_type", filters.entity_type);
    if (filters.entity_id) p.set("entity_id", filters.entity_id);
    const qs = p.toString();
    const raw = await backofficeFetch<unknown>(
      `/api/v1/backoffice/communications/audit${qs ? `?${qs}` : ""}`
    );
    return { rows: rowsFromResponse(raw).map(normalizeAudit), unavailable: false };
  } catch (e: unknown) {
    const st = typeof e === "object" && e && "status" in e ? (e as { status?: number }).status : undefined;
    if (st === 404 || st === 501) return { rows: [], unavailable: true };
    throw e;
  }
}

export async function listInternalNotes(
  entityType: RecipientType,
  entityId: string
): Promise<{ notes: InternalNote[]; unavailable: boolean }> {
  try {
    const t = encodeURIComponent(entityType);
    const id = encodeURIComponent(entityId);
    const raw = await backofficeFetch<unknown>(
      `/api/v1/backoffice/communications/notes/?entity_type=${t}&entity_id=${id}`
    );
    return { notes: rowsFromResponse(raw).map(normalizeNote), unavailable: false };
  } catch (e: unknown) {
    const st = typeof e === "object" && e && "status" in e ? (e as { status?: number }).status : undefined;
    if (st === 404 || st === 501) return { notes: [], unavailable: true };
    throw e;
  }
}

export async function addInternalNote(payload: {
  entity_type: RecipientType;
  entity_id: string;
  body: string;
  staff_display_name: string;
  staff_id?: string;
}) {
  return backofficeFetch<unknown>("/api/v1/backoffice/communications/notes/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getEntityCommunicationSummary(
  entityType: RecipientType,
  entityId: string
): Promise<{ summary: EntityCommSummary | null; unavailable: boolean }> {
  try {
    const t = encodeURIComponent(entityType);
    const id = encodeURIComponent(entityId);
    const raw = await backofficeFetch<unknown>(
      `/api/v1/backoffice/communications/entities/${t}/${id}/summary/`
    );
    const o = asObj(raw);
    const summary: EntityCommSummary = {
      last_communication_title:
        typeof o.last_communication_title === "string" ? o.last_communication_title : undefined,
      last_communication_at:
        typeof o.last_communication_at === "string" ? o.last_communication_at : undefined,
      last_notification_title:
        typeof o.last_notification_title === "string" ? o.last_notification_title : undefined,
      last_notification_at:
        typeof o.last_notification_at === "string" ? o.last_notification_at : undefined,
      last_sent_by_name:
        typeof o.last_sent_by_name === "string" ? o.last_sent_by_name : undefined,
      last_action_summary:
        typeof o.last_action_summary === "string" ? o.last_action_summary : undefined,
    };
    return { summary, unavailable: false };
  } catch (e: unknown) {
    const st = typeof e === "object" && e && "status" in e ? (e as { status?: number }).status : undefined;
    if (st === 404 || st === 501) return { summary: null, unavailable: true };
    throw e;
  }
}
