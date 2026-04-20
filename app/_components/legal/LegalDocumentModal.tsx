"use client";

import { useEffect, useMemo } from "react";
import Button from "@/app/_components/ui/Button";
import { LEGAL_CONTENT_FALLBACK_AR, type LegalDocument } from "@/app/_lib/legalDocuments";
import { sanitizeLegalHtml } from "@/app/_lib/sanitizeLegalHtml";

type Props = {
  open: boolean;
  onClose: () => void;
  document: LegalDocument | null;
  fallbackTitle: string;
};

/** Heuristic: real HTML tags vs accidental "<" in plain Arabic text. */
function isLikelyHtml(s: string): boolean {
  return /<\/?[a-z][a-z0-9]*(?:\s|\/?>)/i.test(s);
}

/** Turn plain legal text into paragraph chunks without crowding one block. */
function paragraphsFromPlainText(text: string): string[] {
  const t = text.replace(/\r\n/g, "\n").trim();
  if (!t) return [];

  let chunks = t
    .split(/\n\s*\n/)
    .map((x) => x.trim())
    .filter(Boolean);

  if (chunks.length <= 1 && t.includes("\n")) {
    chunks = t
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
  }

  return chunks.length ? chunks : [t];
}

export default function LegalDocumentModal({ open, onClose, document, fallbackTitle }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const title = document?.title || fallbackTitle;
  const rawBody = document?.body?.trim() ?? "";
  const showFallback = !rawBody;

  const plainParagraphs = useMemo(() => {
    if (!rawBody) return null;
    if (isLikelyHtml(rawBody)) return null;
    return paragraphsFromPlainText(rawBody);
  }, [rawBody]);

  /** HTML branch only when `isLikelyHtml`; content is sanitized before injection. */
  const sanitizedHtmlBody = useMemo(() => {
    if (!rawBody || plainParagraphs) return "";
    return sanitizeLegalHtml(rawBody);
  }, [rawBody, plainParagraphs]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-doc-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-stone-900/30 backdrop-blur-[3px]"
        onClick={onClose}
        aria-label="إغلاق"
      />
      <div
        className="relative z-[101] flex max-h-[min(92dvh,52rem)] w-full max-w-[min(100%,40rem)] flex-col overflow-hidden rounded-t-[1.375rem] border border-stone-200/80 bg-white shadow-2xl shadow-stone-900/12 sm:max-h-[min(88vh,52rem)] sm:max-w-3xl sm:rounded-[1.375rem]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <header className="shrink-0 border-b border-stone-100 bg-white/95 px-4 py-4 backdrop-blur-sm sm:px-6 sm:py-5">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="min-w-0 flex-1">
              <h2
                id="legal-doc-title"
                className="text-lg font-bold leading-snug text-stone-900 sm:text-xl sm:leading-snug"
              >
                {title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-500 sm:text-[0.8125rem]">
                مرر لأسفل لقراءة النص كاملًا
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stone-200/80 bg-stone-50 text-lg leading-none text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
              aria-label="إغلاق"
            >
              ×
            </button>
          </div>
        </header>

        <div
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain px-4 sm:px-6 [scrollbar-gutter:stable]"
          dir="rtl"
          lang="ar"
        >
          {showFallback ? (
            <p className="legal-doc-content my-6 rounded-2xl bg-sky-50/90 px-4 py-4 text-stone-800 sm:my-8">
              {LEGAL_CONTENT_FALLBACK_AR}
            </p>
          ) : plainParagraphs ? (
            <div className="legal-doc-content pb-6 pt-5 sm:pb-8 sm:pt-7">
              {plainParagraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          ) : sanitizedHtmlBody ? (
            <div
              className="legal-doc-content pb-6 pt-5 sm:pb-8 sm:pt-7 [&_p:first-child]:!mt-0"
              dangerouslySetInnerHTML={{ __html: sanitizedHtmlBody }}
            />
          ) : (
            <p className="legal-doc-content my-6 rounded-2xl bg-sky-50/90 px-4 py-4 text-stone-800 sm:my-8">
              {LEGAL_CONTENT_FALLBACK_AR}
            </p>
          )}
        </div>

        <footer className="shrink-0 border-t border-stone-100 bg-stone-50/50 px-4 py-4 sm:px-6 sm:py-4">
          <Button
            type="button"
            variant="secondary"
            className="w-full border-stone-200/90 bg-white py-2.5 text-[15px] font-semibold text-stone-800 shadow-sm hover:bg-stone-50 sm:w-auto sm:min-w-[8.5rem]"
            onClick={onClose}
          >
            تم، إغلاق
          </Button>
        </footer>
      </div>
    </div>
  );
}
