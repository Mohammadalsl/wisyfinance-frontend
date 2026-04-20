"use client";

import type { LegalDocumentKey } from "@/app/_lib/legalDocuments";

type Props = {
  variant: "trader" | "partner";
  acceptTerms: boolean;
  acceptPrivacy: boolean;
  onAcceptTerms: (v: boolean) => void;
  onAcceptPrivacy: (v: boolean) => void;
  onOpenDocument: (key: LegalDocumentKey) => void;
  validationError?: string | null;
};

export default function RegistrationLegalCheckboxes({
  variant,
  acceptTerms,
  acceptPrivacy,
  onAcceptTerms,
  onAcceptPrivacy,
  onOpenDocument,
  validationError,
}: Props) {
  const termsId = variant === "trader" ? "reg-trader-terms" : "reg-partner-terms";
  const privacyId = "reg-privacy";

  const termsLabel =
    variant === "trader"
      ? "أوافق على شروط وأحكام المتداول"
      : "أوافق على شروط وأحكام الشريك";
  const privacyLabel = "أوافق على سياسة الخصوصية";

  return (
    <div
      className="w-full max-w-full overflow-x-hidden rounded-2xl border border-sky-100/90 bg-gradient-to-b from-sky-50/60 via-white to-white p-5 shadow-sm shadow-sky-100/40 sm:p-6"
      dir="rtl"
    >
      <div className="space-y-2">
        <h2 className="text-lg font-bold tracking-tight text-stone-800 sm:text-xl">
          قبل نكمل 👋
        </h2>
        <p className="text-[15px] leading-7 text-stone-600 sm:text-base sm:leading-8">
          نحتاج موافقتك على بعض الشروط البسيطة
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:mt-7 sm:gap-5">
        <div className="flex gap-3.5 rounded-2xl border border-sky-100/80 bg-white/95 px-4 py-4 shadow-[0_1px_0_rgba(15,23,42,0.04)] sm:gap-4 sm:px-4 sm:py-4">
          <input
            id={termsId}
            type="checkbox"
            checked={acceptTerms}
            onChange={(e) => onAcceptTerms(e.target.checked)}
            className="mt-1.5 h-[1.125rem] w-[1.125rem] shrink-0 rounded border-sky-200 text-sky-600 focus:ring-2 focus:ring-sky-400/30"
            aria-describedby={`${termsId}-read`}
          />
          <div className="min-w-0 flex-1 space-y-2.5">
            <label
              htmlFor={termsId}
              className="block cursor-pointer text-[15px] font-semibold leading-[1.7] text-stone-800 sm:text-base sm:leading-[1.75]"
            >
              {termsLabel}
            </label>
            <button
              id={`${termsId}-read`}
              type="button"
              className="-me-1 block w-fit rounded-lg px-2 py-2 text-left text-[14px] font-semibold leading-snug text-sky-600 underline decoration-sky-300 decoration-2 underline-offset-[5px] transition hover:bg-sky-50/80 hover:text-sky-700 sm:text-[15px] sm:py-1.5"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpenDocument(variant === "trader" ? "trader_terms" : "partner_terms");
              }}
            >
              اقرأ الشروط
            </button>
          </div>
        </div>

        <div className="flex gap-3.5 rounded-2xl border border-sky-100/80 bg-white/95 px-4 py-4 shadow-[0_1px_0_rgba(15,23,42,0.04)] sm:gap-4 sm:px-4 sm:py-4">
          <input
            id={privacyId}
            type="checkbox"
            checked={acceptPrivacy}
            onChange={(e) => onAcceptPrivacy(e.target.checked)}
            className="mt-1.5 h-[1.125rem] w-[1.125rem] shrink-0 rounded border-sky-200 text-sky-600 focus:ring-2 focus:ring-sky-400/30"
            aria-describedby={`${privacyId}-read`}
          />
          <div className="min-w-0 flex-1 space-y-2.5">
            <label
              htmlFor={privacyId}
              className="block cursor-pointer text-[15px] font-semibold leading-[1.7] text-stone-800 sm:text-base sm:leading-[1.75]"
            >
              {privacyLabel}
            </label>
            <button
              id={`${privacyId}-read`}
              type="button"
              className="-me-1 block w-fit rounded-lg px-2 py-2 text-left text-[14px] font-semibold leading-snug text-sky-600 underline decoration-sky-300 decoration-2 underline-offset-[5px] transition hover:bg-sky-50/80 hover:text-sky-700 sm:text-[15px] sm:py-1.5"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpenDocument("privacy");
              }}
            >
              اقرأ التفاصيل
            </button>
          </div>
        </div>
      </div>

      {validationError ? (
        <p
          className="mt-5 rounded-2xl border border-rose-100/80 bg-rose-50/90 px-4 py-3 text-[14px] font-semibold leading-7 text-rose-800 sm:mt-6 sm:text-[15px]"
          role="alert"
        >
          {validationError}
        </p>
      ) : null}
    </div>
  );
}
