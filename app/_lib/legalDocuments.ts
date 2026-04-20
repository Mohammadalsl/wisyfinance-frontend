import { apiFetch } from "@/app/_lib/api";

export type LegalDocumentKey = "trader_terms" | "partner_terms" | "privacy";

export type LegalDocument = {
  key: LegalDocumentKey;
  title: string;
  /** HTML or plain text from backend */
  body: string;
  version?: string;
};

/** Shown in modal when content is missing or empty (never show blank UI). */
export const LEGAL_CONTENT_FALLBACK_AR = "تعذر تحميل النص، حاول مرة أخرى";

type JsonRecord = Record<string, unknown>;

function asRecord(v: unknown): JsonRecord {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as JsonRecord) : {};
}

const DEFAULT_TITLES: Record<LegalDocumentKey, string> = {
  trader_terms: "شروط وأحكام المتداول",
  partner_terms: "شروط وأحكام الشريك",
  privacy: "سياسة الخصوصية",
};

function extractContent(block: JsonRecord): string {
  const raw = block.content ?? block.body ?? block.html_content ?? block.text ?? block.full_text;
  if (typeof raw !== "string") return "";
  return raw.trim();
}

/** Prefer top-level keys; unwrap common `{ data: { … } }` shapes. */
function activeResponseRoot(data: unknown): JsonRecord {
  const o = asRecord(data);
  const hasNestedDoc = (r: JsonRecord) =>
    r.trader_terms != null || r.partner_terms != null || r.privacy != null;

  if (hasNestedDoc(o)) return o;
  const nested = o.data ?? o.result;
  if (nested && typeof nested === "object" && !Array.isArray(nested)) {
    const inner = asRecord(nested);
    if (hasNestedDoc(inner)) return inner;
  }
  return o;
}

function blockToDoc(key: LegalDocumentKey, block: unknown): LegalDocument {
  const b = asRecord(block);
  const body = extractContent(b);
  const titleRaw = b.title ?? b.name;
  const title =
    typeof titleRaw === "string" && titleRaw.trim() ? titleRaw.trim() : DEFAULT_TITLES[key];
  const version =
    typeof b.version === "string"
      ? b.version
      : typeof b.revision === "string"
        ? b.revision
        : undefined;
  return { key, title, body, version };
}

/**
 * Fetches active legal bundle from `GET /api/v1/legal/active/`.
 * Expects top-level keys like `trader_terms`, `partner_terms`, `privacy` with nested `.content`.
 */
export async function fetchActiveLegalDocuments(): Promise<LegalDocument[]> {
  try {
    const data = await apiFetch<unknown>("/api/v1/legal/active/");
    const o = activeResponseRoot(data);
    const keys: LegalDocumentKey[] = ["trader_terms", "partner_terms", "privacy"];
    const out: LegalDocument[] = [];
    for (const key of keys) {
      if (!(key in o)) continue;
      out.push(blockToDoc(key, o[key]));
    }
    return out;
  } catch {
    return [];
  }
}

export function getDocumentByKey(
  docs: LegalDocument[],
  key: LegalDocumentKey
): LegalDocument | undefined {
  return docs.find((d) => d.key === key);
}
