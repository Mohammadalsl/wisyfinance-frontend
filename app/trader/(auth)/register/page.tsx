"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopNav from "@/app/_components/TopNav";
import SiteFooter from "@/app/_components/SiteFooter";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import Button from "@/app/_components/ui/Button";
import Badge from "@/app/_components/ui/Badge";
import { apiFetch, API_BASE_URL } from "@/app/_lib/api";
import { formatAuthErrorDetailOnly, isUserVisibleFieldErrorKey } from "@/app/_lib/formatAuthError";
import { fetchApprovedPlatformsCatalog } from "@/app/trader/_lib/fetchApprovedPlatformsCatalog";
import { fetchTraderDevOtpToTerminal, loggedFetch } from "@/app/_lib/devlog";
import PlatformSelectionDetail from "@/app/trader/_components/PlatformSelectionDetail";
import {
  APPROVED_PLATFORMS_EMPTY_MESSAGE_AR,
  platformOptionLabel,
  type ApprovedPlatform,
} from "@/app/trader/_lib/approvedPlatformUi";
import {
  fetchActiveLegalDocuments,
  getDocumentByKey,
  type LegalDocument,
  type LegalDocumentKey,
} from "@/app/_lib/legalDocuments";
import LegalDocumentModal from "@/app/_components/legal/LegalDocumentModal";
import RegistrationLegalCheckboxes from "@/app/_components/legal/RegistrationLegalCheckboxes";

type FieldErrors = Record<string, string[]>;

function apiValueToFieldErrors(v: unknown): string[] | null {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string" && v.trim()) return [v];
  return null;
}

export default function TraderRegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    national_id: "",
    sector: "PRIVATE",
    phone: "",
    email: "",
    preferred_platform_id: "",
    otp_channel: "SMS",
  });

  const [approvedPlatforms, setApprovedPlatforms] = useState<ApprovedPlatform[]>([]);
  const [platformsLoading, setPlatformsLoading] = useState(true);

  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [sent, setSent] = useState(false);

  const [legalDocuments, setLegalDocuments] = useState<LegalDocument[]>([]);
  const [acceptTraderTerms, setAcceptTraderTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalDoc, setLegalModalDoc] = useState<LegalDocument | null>(null);
  const [legalModalFallbackTitle, setLegalModalFallbackTitle] = useState("");
  const [legalValidationError, setLegalValidationError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchActiveLegalDocuments().then((docs) => {
      if (!cancelled) setLegalDocuments(docs);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setPlatformsLoading(true);
      try {
        const list = await fetchApprovedPlatformsCatalog();
        if (cancelled) return;
        setApprovedPlatforms(list);
        setForm((prev) => {
          const stillValid =
            prev.preferred_platform_id.trim() &&
            list.some((p) => String(p.id) === prev.preferred_platform_id);
          if (stillValid) return prev;
          return { ...prev, preferred_platform_id: "" };
        });
      } catch {
        if (!cancelled) {
          setApprovedPlatforms([]);
          setForm((prev) => ({ ...prev, preferred_platform_id: "" }));
        }
      } finally {
        if (!cancelled) setPlatformsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const canSubmit = useMemo(() => {
    return (
      form.first_name.trim() &&
      form.last_name.trim() &&
      form.national_id.trim() &&
      form.phone.trim() &&
      acceptTraderTerms &&
      acceptPrivacy
    );
  }, [form, acceptTraderTerms, acceptPrivacy]);

  function openLegalModal(key: LegalDocumentKey) {
    const doc = getDocumentByKey(legalDocuments, key);
    setLegalModalDoc(doc ?? null);
    setLegalModalFallbackTitle(
      key === "privacy"
        ? "سياسة الخصوصية"
        : key === "trader_terms"
        ? "شروط وأحكام المتداول"
        : "شروط وأحكام الشريك"
    );
    setLegalModalOpen(true);
  }

  const selectedApprovedPlatform = useMemo((): ApprovedPlatform | null => {
    const id = form.preferred_platform_id.trim();
    if (!id) return null;
    return approvedPlatforms.find((p) => String(p.id) === id) ?? null;
  }, [form.preferred_platform_id, approvedPlatforms]);

  function update(k: keyof typeof form, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
    setDetail(null);
    setSent(false);
    setFieldErrors((p) => ({ ...p, [k]: [] }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDetail(null);
    setSent(false);
    setFieldErrors({});

    if (!canSubmit) {
      if (!acceptTraderTerms || !acceptPrivacy) {
        setLegalValidationError(
          "يجب الموافقة على شروط وأحكام المتداول وعلى سياسة الخصوصية لإكمال التسجيل."
        );
      }
      setDetail("فضلا عبئ جميع الحقول المطلوبة والموافقة على الوثائق القانونية.");
      return;
    }

    setLegalValidationError(null);
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        first_name: form.first_name,
        last_name: form.last_name,
        national_id: form.national_id,
        sector: form.sector,
        phone: form.phone,
        otp_channel: form.otp_channel,
        terms_accepted: true,
        privacy_accepted: true,
      };

      const platformId = form.preferred_platform_id.trim();
      if (platformId && approvedPlatforms.some((p) => String(p.id) === platformId)) {
        payload.preferred_platform_id = Number(platformId);
      }

      if (form.email.trim()) {
        payload.email = form.email;
      }

      await apiFetch("/api/v1/trader/auth/register/", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      await loggedFetch(
        `${API_BASE_URL}/api/v1/trader/auth/request-otp/`,
        "/api/v1/trader/auth/request-otp/",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: form.phone.trim(),
            otp_channel: form.otp_channel,
          }),
        }
      );

      void fetchTraderDevOtpToTerminal(form.phone.trim());

      sessionStorage.setItem("trader_pending_identifier", form.phone.trim());
      sessionStorage.setItem("trader_pending_channel", form.otp_channel);

      setSent(true);
      router.push("/trader/otp");
    } catch (err: any) {
      if (err?.data && typeof err.data === "object") {
        const fe: FieldErrors = {};
        for (const [k, v] of Object.entries(err.data)) {
          if (k === "detail" || k === "message" || k === "non_field_errors") continue;
          if (!isUserVisibleFieldErrorKey(k)) continue;
          const parsed = apiValueToFieldErrors(v);
          if (parsed) fe[k] = parsed;
        }
        if (Object.keys(fe).length) setFieldErrors(fe);
        const banner = formatAuthErrorDetailOnly(err.data, "");
        if (banner.trim()) setDetail(banner);
        else if (!Object.keys(fe).length) setDetail("حدث خطأ غير متوقع.");
      } else {
        setDetail("حدث خطأ غير متوقع.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />
      <section className="relative flex-1 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1677ff]/10 via-white to-transparent" />
        <Container className="relative py-10">
          <div className="flex items-center gap-2">
            <Badge>متداول</Badge>
          </div>

          <div className="mt-3 flex items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">تسجيل متداول</h1>
              <p className="mt-2 text-slate-600">
                عبئ بياناتك لإرسال رمز التحقق.
              </p>
            </div>
            <Link className="text-sm underline text-slate-700" href="/">
              العودة للرئيسية
            </Link>
          </div>

          <Card className="mt-6 p-5 sm:p-6">
            <form onSubmit={onSubmit} className="grid gap-5">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="الاسم الأول" error={fieldErrors.first_name}>
                  <Input value={form.first_name} onChange={(e) => update("first_name", e.target.value)} />
                </Field>
                <Field label="اسم العائلة" error={fieldErrors.last_name}>
                  <Input value={form.last_name} onChange={(e) => update("last_name", e.target.value)} />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="رقم الهوية الوطنية" error={fieldErrors.national_id}>
                  <Input value={form.national_id} onChange={(e) => update("national_id", e.target.value)} />
                </Field>

                <Field label="القطاع" error={fieldErrors.sector}>
                  <select
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                    value={form.sector}
                    onChange={(e) => update("sector", e.target.value)}
                  >
                    <option value="PRIVATE">خاص</option>
                    <option value="GOVERNMENT">حكومي</option>
                    <option value="STUDENT">طالب</option>
                    <option value="OTHER">أخرى</option>
                  </select>
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="رقم الجوال" error={fieldErrors.phone}>
                  <Input placeholder="050xxxxxxx" value={form.phone} onChange={(e) => update("phone", e.target.value)} />
                </Field>
                <Field label="البريد الإلكتروني (اختياري)" error={fieldErrors.email}>
                  <Input type="email" placeholder="you@example.com" value={form.email} onChange={(e) => update("email", e.target.value)} />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-900">
                    المنصة المفضلة (اختياري)
                  </label>
                  <select
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 disabled:bg-slate-50 disabled:text-slate-500"
                    value={form.preferred_platform_id}
                    onChange={(e) => update("preferred_platform_id", e.target.value)}
                    disabled={platformsLoading || (!platformsLoading && approvedPlatforms.length === 0)}
                    aria-busy={platformsLoading}
                  >
                    {platformsLoading ? (
                      <option value="">جاري تحميل المنصات...</option>
                    ) : approvedPlatforms.length === 0 ? (
                      <option value="">{APPROVED_PLATFORMS_EMPTY_MESSAGE_AR}</option>
                    ) : (
                      <>
                        <option value="">اختر المنصة (اختياري)</option>
                        {approvedPlatforms.map((p) => (
                          <option key={p.id} value={String(p.id)}>
                            {platformOptionLabel(p)}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                  {!platformsLoading && approvedPlatforms.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-600" role="status">
                      {APPROVED_PLATFORMS_EMPTY_MESSAGE_AR} يمكنك إكمال التسجيل بدون اختيار منصة.
                    </p>
                  ) : null}
                  {fieldErrors.preferred_platform_id?.length ? (
                    <div className="mt-1 text-xs text-red-600">
                      {fieldErrors.preferred_platform_id[0]}
                    </div>
                  ) : null}
                  <PlatformSelectionDetail platform={selectedApprovedPlatform} />
                </div>

                <Field label="قناة الإرسال" error={fieldErrors.otp_channel}>
                  <select
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                    value={form.otp_channel}
                    onChange={(e) => update("otp_channel", e.target.value)}
                  >
                    <option value="SMS">SMS</option>
                    <option value="EMAIL">البريد الإلكتروني</option>
                  </select>
                </Field>
              </div>

              <div className="col-span-full border-t border-stone-100 pt-1">
                <RegistrationLegalCheckboxes
                  variant="trader"
                  acceptTerms={acceptTraderTerms}
                  acceptPrivacy={acceptPrivacy}
                  onAcceptTerms={(v) => {
                    setAcceptTraderTerms(v);
                    setLegalValidationError(null);
                  }}
                  onAcceptPrivacy={(v) => {
                    setAcceptPrivacy(v);
                    setLegalValidationError(null);
                  }}
                  onOpenDocument={openLegalModal}
                  validationError={legalValidationError}
                />
              </div>

              <Button
                disabled={loading || !canSubmit}
                type="submit"
                className="col-span-full mt-1 w-full sm:mt-0 sm:w-auto sm:justify-self-end"
              >
                {loading ? "جاري الإرسال..." : "إرسال رمز التحقق"}
              </Button>

              {detail ? <Alert text={detail} /> : null}
              {sent ? <Alert text="تم إرسال رمز التحقق." /> : null}
            </form>
          </Card>
        </Container>
      </section>
      <LegalDocumentModal
        open={legalModalOpen}
        onClose={() => setLegalModalOpen(false)}
        document={legalModalDoc}
        fallbackTitle={legalModalFallbackTitle}
      />
      <SiteFooter contactHref="/contact" />
    </main>
  );
}

function Field({
  label,
  children,
  error,
}: {
  label: string;
  children: React.ReactNode;
  error?: string[];
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      {children}
      {error?.length ? (
        <div className="mt-1 text-xs text-red-600">{error[0]}</div>
      ) : null}
    </div>
  );
}

function Alert({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
      {text}
    </div>
  );
}
