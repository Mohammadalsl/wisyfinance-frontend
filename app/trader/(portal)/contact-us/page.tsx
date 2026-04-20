"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import Button from "@/app/_components/ui/Button";
import { CONTACT_SUBMIT_PATH } from "@/app/_lib/paths";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { formatInt } from "@/app/_lib/format";
import { getTraderToken } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import {
  formatTraderWalletNumber,
  traderDisplayFullName,
  type TraderMeProfile,
} from "@/app/trader/_lib/traderProfileUi";
import { useRouter } from "next/navigation";
import { devBypassEnabled } from "@/app/_lib/runtime";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";
import {
  clampField,
  CONTACT_FORM_LIMITS as CONTACT_LIMITS,
  CONTACT_SUBMIT_COOLDOWN_MS,
  stripHeaderLikeNewlines,
} from "@/app/_lib/contactForm";

type FieldErrors = Partial<Record<"subject" | "message", string>>;

function firstDrfFieldMessage(data: unknown, field: string): string | undefined {
  if (!data || typeof data !== "object" || Array.isArray(data)) return undefined;
  const v = (data as Record<string, unknown>)[field];
  if (Array.isArray(v) && v.length) return String(v[0]);
  if (typeof v === "string" && v.trim()) return v.trim();
  return undefined;
}

function mapContactErrors(data: unknown): { general: string | null; fields: FieldErrors } {
  const fields: FieldErrors = {};
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { general: null, fields };
  }
  const d = data as Record<string, unknown>;
  for (const key of ["subject", "message"] as const) {
    const msg = firstDrfFieldMessage(data, key);
    if (msg) fields[key] = msg;
  }
  let general: string | null = null;
  if (typeof d.detail === "string" && d.detail.trim()) {
    general = d.detail.trim();
  } else if (Array.isArray(d.non_field_errors) && d.non_field_errors.length) {
    general = d.non_field_errors.map(String).join(" ");
  } else if (d.detail && typeof d.detail === "object" && !Array.isArray(d.detail)) {
    const nested = d.detail as Record<string, unknown>;
    for (const key of ["subject", "message"] as const) {
      const msg = firstDrfFieldMessage(nested, key);
      if (msg) fields[key] = msg;
    }
    if (typeof nested.detail === "string" && nested.detail.trim()) {
      general = nested.detail.trim();
    }
  }
  return { general, fields };
}

const mockProfileForDev: TraderMeProfile = {
  first_name: "مشعل",
  last_name: "العمري",
  name: "مشعل العمري",
  wallet_number: "WF-WLT-10001",
  national_id: "1234567890",
  phone: "0500000000",
};

export default function TraderContactUsPage() {
  const router = useRouter();
  const { hasRealToken } = useTraderPortalSession();
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<TraderMeProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [, bumpCooldownUi] = useState(0);

  const canSubmit = Boolean(hasRealToken && token);

  const cooldownRemainingSec =
    cooldownUntil != null && Date.now() < cooldownUntil
      ? Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000))
      : 0;

  useEffect(() => {
    if (!cooldownUntil || Date.now() >= cooldownUntil) return;
    const id = setInterval(() => {
      if (Date.now() >= cooldownUntil) {
        setCooldownUntil(null);
        clearInterval(id);
      } else {
        bumpCooldownUi((n) => n + 1);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownUntil]);

  useEffect(() => {
    if (!hasRealToken && !devBypassEnabled) {
      router.replace("/trader/login");
      return;
    }
    const t = getTraderToken();
    setToken(t);
    if (!hasRealToken) {
      setProfile(mockProfileForDev);
      setProfileLoading(false);
      return;
    }
    if (!t) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    authenticatedFetch("/api/v1/trader/me/", t)
      .then((data) =>
        setProfile(typeof data === "object" && data ? (data as TraderMeProfile) : null)
      )
      .catch(() => setProfile(null))
      .finally(() => setProfileLoading(false));
  }, [hasRealToken, router]);

  function resetErrors() {
    setGeneralError(null);
    setFieldErrors({});
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    resetErrors();
    setSuccess(false);

    if (!canSubmit || !token) {
      setGeneralError("يرجى تسجيل الدخول لإرسال الرسالة.");
      return;
    }

    if (cooldownUntil != null && Date.now() < cooldownUntil) {
      setGeneralError(
        `يمكنك المحاولة مجدداً بعد ${Math.ceil((cooldownUntil - Date.now()) / 1000)} ثانية.`
      );
      return;
    }

    const subjectS = clampField(stripHeaderLikeNewlines(subject), CONTACT_LIMITS.subject);
    const messageS = clampField(message.trim(), CONTACT_LIMITS.message);
    if (!subjectS) {
      setFieldErrors({ subject: "يرجى إدخال الموضوع." });
      return;
    }
    if (!messageS) {
      setFieldErrors({ message: "يرجى إدخال الرسالة." });
      return;
    }

    setSubmitting(true);
    try {
      await authenticatedFetch(CONTACT_SUBMIT_PATH, token, {
        method: "POST",
        body: JSON.stringify({
          subject: subjectS,
          message: messageS,
        }),
      });
      setCooldownUntil(Date.now() + CONTACT_SUBMIT_COOLDOWN_MS);
      setSuccess(true);
      setSubject("");
      setMessage("");
    } catch (err: unknown) {
      const e = err as { data?: unknown; message?: string; status?: number };
      const { general, fields } = mapContactErrors(e.data);
      if (Object.keys(fields).length) setFieldErrors(fields);
      if (general) {
        setGeneralError(general);
      } else if (Object.keys(fields).length === 0) {
        setGeneralError(
          formatAuthErrorPayload(
            e.data,
            "تعذر إرسال الرسالة. تحقق من الاتصال وحاول مرة أخرى."
          )
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  const displayName = profile ? traderDisplayFullName(profile) : "—";
  const rawNationalId = profile
    ? profile["national_id"] ?? profile["nationalId"]
    : undefined;
  const displayNationalId =
    rawNationalId != null && String(rawNationalId).trim()
      ? formatInt(String(rawNationalId))
      : "—";
  const displayWallet = profile ? formatTraderWalletNumber(profile.wallet_number) : "—";
  const rawPhone = profile ? profile["phone"] : undefined;
  const displayPhone =
    rawPhone != null && String(rawPhone).trim() ? String(rawPhone).trim() : "—";

  return (
    <div className="min-h-[60vh]" dir="rtl">
      <Container className="py-6 sm:py-8 md:py-10 max-w-xl md:max-w-2xl px-4 sm:px-6">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            تواصل معنا
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            إذا كان لديك استفسار أو ملاحظة، أرسل رسالتك وسيتواصل معك فريق ويسي فاينانس.
          </p>
        </div>

        {!hasRealToken ? (
          <div
            className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            role="status"
          >
            وضع المعاينة — لإرسال رسالة حقيقية سجّل الدخول كمتداول.
          </div>
        ) : null}

        <Card className="p-5 sm:p-6 md:p-8 shadow-sm border-slate-200/80">
          {success ? (
            <div
              className="rounded-xl border border-green-200 bg-green-50 p-4 sm:p-5 text-sm sm:text-base text-green-800 text-center font-medium"
              role="status"
            >
              تم إرسال رسالتك بنجاح
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-5 sm:space-y-6">
              {generalError ? (
                <div
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                  role="alert"
                >
                  {generalError}
                </div>
              ) : null}

              {profileLoading ? (
                <p className="text-sm text-slate-500 py-2">جاري تحميل بياناتك...</p>
              ) : profile ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 sm:p-5 text-sm text-slate-800 space-y-3">
                  <p className="text-xs font-semibold text-slate-500 border-b border-slate-200/80 pb-2">
                    بياناتك المرسلة مع الطلب (للعرض فقط)
                  </p>
                  <dl className="grid gap-2 sm:gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2 gap-0.5">
                      <dt className="text-slate-500 shrink-0 min-w-[7rem]">الاسم</dt>
                      <dd className="font-medium text-slate-900">{displayName}</dd>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2 gap-0.5">
                      <dt className="text-slate-500 shrink-0 min-w-[7rem]">رقم الهوية</dt>
                      <dd className="font-mono tabular-nums text-slate-900 ltr text-start" dir="ltr">
                        {displayNationalId}
                      </dd>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2 gap-0.5">
                      <dt className="text-slate-500 shrink-0 min-w-[7rem]">رقم المحفظة</dt>
                      <dd
                        className="font-mono tabular-nums text-slate-900 ltr text-start break-all"
                        dir="ltr"
                      >
                        {displayWallet}
                      </dd>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2 gap-0.5">
                      <dt className="text-slate-500 shrink-0 min-w-[7rem]">رقم الجوال</dt>
                      <dd className="font-mono tabular-nums text-slate-900 ltr text-start" dir="ltr">
                        {displayPhone}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div
                  className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
                  role="status"
                >
                  تعذر تحميل ملفك. يمكنك المحاولة لاحقاً؛ سيتم ربط رسالتك بحسابك عند نجاح الإرسال.
                </div>
              )}

              <div>
                <label htmlFor="trader-contact-subject" className="block text-sm font-medium text-slate-700 mb-1.5">
                  الموضوع <span className="text-red-500 font-normal">*</span>
                </label>
                <Input
                  id="trader-contact-subject"
                  value={subject}
                  maxLength={CONTACT_LIMITS.subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setFieldErrors((f) => ({ ...f, subject: undefined }));
                  }}
                  disabled={profileLoading}
                  className="text-right"
                  aria-invalid={Boolean(fieldErrors.subject)}
                />
                {fieldErrors.subject ? (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.subject}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="trader-contact-message" className="block text-sm font-medium text-slate-700 mb-1.5">
                  الرسالة <span className="text-red-500 font-normal">*</span>
                </label>
                <textarea
                  id="trader-contact-message"
                  value={message}
                  maxLength={CONTACT_LIMITS.message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setFieldErrors((f) => ({ ...f, message: undefined }));
                  }}
                  disabled={profileLoading}
                  rows={5}
                  dir="auto"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 resize-y min-h-[132px] text-right"
                  aria-invalid={Boolean(fieldErrors.message)}
                />
                {fieldErrors.message ? (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.message}</p>
                ) : null}
              </div>

              <Button
                type="submit"
                className="w-full sm:min-h-11"
                disabled={
                  submitting || profileLoading || !canSubmit || cooldownRemainingSec > 0
                }
              >
                {submitting
                  ? "جاري الإرسال..."
                  : cooldownRemainingSec > 0
                    ? `انتظر ${cooldownRemainingSec} ثانية…`
                    : "إرسال الرسالة"}
              </Button>
              {cooldownRemainingSec > 0 ? (
                <p className="text-center text-xs text-slate-500">
                  فترة انتظار قصيرة بعد الإرسال الناجح (حماية بسيطة في المتصفح — لا تغني عن حدود الخادم).
                </p>
              ) : null}
            </form>
          )}

          {success ? (
            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                type="button"
                variant="secondary"
                className="flex-1 min-w-[140px]"
                onClick={() => setSuccess(false)}
              >
                إرسال رسالة أخرى
              </Button>
              <Link href="/trader/home" className="flex-1 min-w-[140px]">
                <Button type="button" variant="secondary" className="w-full">
                  العودة للرئيسية
                </Button>
              </Link>
            </div>
          ) : null}
        </Card>
      </Container>
    </div>
  );
}
