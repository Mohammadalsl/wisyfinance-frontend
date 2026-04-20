"use client";

import React, { useMemo, useState, useEffect, useRef } from "react";
import Link from "next/link";
import TopNav from "@/app/_components/TopNav";
import SiteFooter from "@/app/_components/SiteFooter";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Badge from "@/app/_components/ui/Badge";
import Input from "@/app/_components/ui/Input";
import Button, { buttonClasses } from "@/app/_components/ui/Button";
import { apiFetch } from "@/app/_lib/api";
import { formatAuthErrorDetailOnly, isUserVisibleFieldErrorKey } from "@/app/_lib/formatAuthError";
import { marketLabelAr, SUPPORTED_MARKET_OPTIONS } from "@/app/_lib/supportedMarkets";
import {
  fetchActiveLegalDocuments,
  getDocumentByKey,
  type LegalDocument,
  type LegalDocumentKey,
} from "@/app/_lib/legalDocuments";
import LegalDocumentModal from "@/app/_components/legal/LegalDocumentModal";
import RegistrationLegalCheckboxes from "@/app/_components/legal/RegistrationLegalCheckboxes";

type FieldErrors = Record<string, string[]>;

const PLATFORM_DESC_MAX = 30;

const BUSINESS_TYPE_OPTIONS = [
  { value: "CRYPTO", label: "كريبتو" },
  { value: "FINTECH", label: "فنتك" },
  { value: "PROPTECH", label: "تقنية عقارية" },
  { value: "OTHER", label: "آخر" },
] as const;

function apiValueToFieldErrors(v: unknown): string[] | null {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string" && v.trim()) return [v];
  return null;
}

function Step({ n, title, desc }: { n: number; title: string; desc: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1677ff] text-white text-sm font-bold">
          {n}
        </div>
        <div>
          <div className="font-semibold">{title}</div>
          <div className="mt-1 text-sm text-slate-600">{desc}</div>
        </div>
      </div>
    </Card>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string[];
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">
        {label} {required && <span className="text-red-600">*</span>}
      </label>
      {children}
      {error?.length ? (
        <div className="mt-1 text-xs text-red-600">{error[0]}</div>
      ) : null}
    </div>
  );
}

export default function PartnerRegisterPage() {
  const [form, setForm] = useState({
    name: "",
    display_name: "",
    official_email: "",
    password: "",
    contact_phone: "",
    country: "SA",
    primary_color_hex: "#111827",
    terms_url: "",
    website_url: "",
    business_type: "",
    custom_business_type: "",
    platform_description: "",
    cr_number: "",
    // UI-only fields (not sent to backend)
    integration_method: "OAUTH_WEBHOOKS",
    callback_url: "",
    webhook_url: "",
    ip_allowlist: "",
    monthly_trading_volume: "",
    monthly_funding_value: "",
    supported_markets: [] as string[],
    settlement_account: "",
    bank_name: "",
    settlement_cycle: "DAILY",
  });

  const [loading, setLoading] = useState(false);
  const [serverDetail, setServerDetail] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [successData, setSuccessData] = useState<any>(null);
  const [acceptPartnerTerms, setAcceptPartnerTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [legalDocuments, setLegalDocuments] = useState<LegalDocument[]>([]);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalDoc, setLegalModalDoc] = useState<LegalDocument | null>(null);
  const [legalModalFallbackTitle, setLegalModalFallbackTitle] = useState("");
  const [legalAcceptanceError, setLegalAcceptanceError] = useState<string | null>(null);
  const [marketsDropdownOpen, setMarketsDropdownOpen] = useState(false);
  const marketsDropdownRef = useRef<HTMLDivElement>(null);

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
    function handleClickOutside(event: MouseEvent) {
      if (
        marketsDropdownRef.current &&
        !marketsDropdownRef.current.contains(event.target as Node)
      ) {
        setMarketsDropdownOpen(false);
      }
    }

    if (marketsDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [marketsDropdownOpen]);

  const hexOk = useMemo(
    () => /^#[0-9A-Fa-f]{6}$/.test(form.primary_color_hex),
    [form.primary_color_hex]
  );

  const isPending = successData?.status === "PENDING";

  const legalAcceptanceComplete = acceptPartnerTerms && acceptPrivacy;

  function update(k: keyof typeof form, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
    setServerDetail(null);
    setSuccessData(null);
    setFieldErrors((p) => ({ ...p, [k]: [] }));
  }

  function updateBusinessType(v: string) {
    setForm((p) => ({
      ...p,
      business_type: v,
      ...(v !== "OTHER" ? { custom_business_type: "" } : {}),
    }));
    setServerDetail(null);
    setSuccessData(null);
    setFieldErrors((p) => ({
      ...p,
      business_type: [],
      custom_business_type: [],
    }));
  }

  function validateClient(): boolean {
    const errs: FieldErrors = {};
    const required: (keyof typeof form)[] = [
      "name",
      "display_name",
      "official_email",
      "password",
      "contact_phone",
      "country",
      "primary_color_hex",
      "website_url",
      "cr_number",
    ];

    for (const k of required) {
      if (!String(form[k]).trim()) {
        errs[k] = ["هذا الحقل مطلوب"];
      }
    }

    const businessTypeOk = BUSINESS_TYPE_OPTIONS.some(
      (o) => o.value === form.business_type
    );
    if (!businessTypeOk) {
      errs.business_type = ["هذا الحقل مطلوب"];
    }

    if (form.business_type === "OTHER" && !form.custom_business_type.trim()) {
      errs.custom_business_type = ["هذا الحقل مطلوب"];
    }

    const desc = form.platform_description.trim();
    if (!desc) {
      errs.platform_description = ["هذا الحقل مطلوب"];
    } else if (desc.length > PLATFORM_DESC_MAX) {
      errs.platform_description = [`الحد الأقصى ${PLATFORM_DESC_MAX} حرفاً`];
    }

    if (form.primary_color_hex && !hexOk) {
      errs.primary_color_hex = ["صيغة اللون يجب أن تكون مثل: #111827"];
    }

    if (!acceptPartnerTerms) {
      errs.terms_accepted = ["يجب الموافقة على شروط وأحكام الشريك"];
    }
    if (!acceptPrivacy) {
      errs.privacy_accepted = ["يجب الموافقة على سياسة الخصوصية"];
    }

    setFieldErrors(errs);
    const ok = Object.keys(errs).length === 0;
    if (!ok && (!acceptPartnerTerms || !acceptPrivacy)) {
      setLegalAcceptanceError(
        "يجب تأشير الموافقة على شروط وأحكام الشريك وعلى سياسة الخصوصية قبل إرسال الطلب."
      );
    } else {
      setLegalAcceptanceError(null);
    }
    return ok;
  }

  function openLegalModal(key: LegalDocumentKey) {
    const doc = getDocumentByKey(legalDocuments, key);
    setLegalModalDoc(doc ?? null);
    setLegalModalFallbackTitle(
      key === "privacy"
        ? "سياسة الخصوصية"
        : key === "partner_terms"
        ? "شروط وأحكام الشريك"
        : "شروط وأحكام المتداول"
    );
    setLegalModalOpen(true);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerDetail(null);
    setSuccessData(null);
    setFieldErrors({});

    if (!validateClient()) return;

    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name,
        display_name: form.display_name,
        official_email: form.official_email,
        password: form.password,
        contact_phone: form.contact_phone,
        country: form.country,
        primary_color_hex: form.primary_color_hex,
        website_url: form.website_url,
        business_type: form.business_type,
        custom_business_type:
          form.business_type === "OTHER"
            ? form.custom_business_type.trim()
            : "",
        platform_description: form.platform_description.trim(),
        cr_number: form.cr_number.trim(),
        terms_accepted: true,
        privacy_accepted: true,
      };

      const data = await apiFetch("/api/v1/partners/register/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setSuccessData(data);
    } catch (err: any) {
      if (err?.status === 409) {
        setServerDetail("يبدو أن المنصة مسجلة مسبقاً.");
      } else if (err?.data && typeof err.data === "object") {
        const fe: FieldErrors = {};
        for (const [k, v] of Object.entries(err.data)) {
          if (k === "detail" || k === "message" || k === "non_field_errors") continue;
          if (!isUserVisibleFieldErrorKey(k)) continue;
          const parsed = apiValueToFieldErrors(v);
          if (parsed) fe[k] = parsed;
        }
        if (Object.keys(fe).length) setFieldErrors(fe);
        const banner = formatAuthErrorDetailOnly(err.data, "");
        if (banner.trim()) setServerDetail(banner);
        else if (!Object.keys(fe).length) setServerDetail("حدث خطأ غير متوقع.");
      } else {
        setServerDetail("حدث خطأ غير متوقع.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1677ff]/10 via-white to-transparent" />
        <Container className="relative py-12 md:py-16">
          <div className="max-w-3xl">
            <div className="space-y-5">
              <h1 className="text-3xl md:text-4xl font-bold leading-tight">
                بوابة شركاء منصات التداول
              </h1>
              <p className="text-slate-600 leading-7">
                انضم إلى شبكة شركاء ويسي فاينانس وقدم خدمات التمويل لمتداوليك. ابدأ
                التكامل بسهولة عبر OAuth و Webhooks.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#apply"
                  className={buttonClasses("primary")}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById("apply")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  قدّم الآن
                </a>
                <a
                  href="#how-partner"
                  className={buttonClasses("secondary")}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById("how-partner")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  كيف نعمل للشراكة
                </a>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* How Partner Works */}
      <section id="how-partner" className="py-12 scroll-mt-24">
        <Container>
          <h2 className="text-2xl font-bold mb-6">كيف تعمل الشراكة؟</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Step
              n={1}
              title="تقديم الطلب"
              desc="بيانات الشركة والاتفاقيات الأساسية"
            />
            <Step
              n={2}
              title="التحقق"
              desc="KYC/KYB ومراجعة المخاطر"
            />
            <Step
              n={3}
              title="التكامل"
              desc="OAuth/Webhooks أو API"
            />
            <Step
              n={4}
              title="تشغيل"
              desc="بدء التشغيل بعد الموافقة"
            />
          </div>
        </Container>
      </section>

      {/* Main Form Section */}
      <section id="apply" className="py-12 scroll-mt-24 bg-slate-50">
        <Container>
          <h2 className="text-2xl font-bold mb-6">طلب شراكة المنصة</h2>

          <Card className="overflow-x-hidden p-5 sm:p-6">
            <form onSubmit={onSubmit} className="space-y-8 md:space-y-10">
              {/* 1. Company Data */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">
                  بيانات الشركة
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="اسم الشركة القانوني"
                    required
                    error={fieldErrors.name}
                  >
                    <Input
                      value={form.name}
                      onChange={(e) => update("name", e.target.value)}
                      placeholder="Rose Markets"
                    />
                  </Field>
                  <Field
                    label="الاسم الظاهر"
                    required
                    error={fieldErrors.display_name}
                  >
                    <Input
                      value={form.display_name}
                      onChange={(e) => update("display_name", e.target.value)}
                      placeholder="Alsulamy Markets"
                    />
                  </Field>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="البريد الرسمي"
                    required
                    error={fieldErrors.official_email}
                  >
                    <Input
                      type="email"
                      value={form.official_email}
                      onChange={(e) => update("official_email", e.target.value)}
                      placeholder="ops@alsulamy.example"
                    />
                  </Field>
                  <Field
                    label="كلمة المرور"
                    required
                    error={fieldErrors.password}
                  >
                    <Input
                      type="password"
                      value={form.password}
                      onChange={(e) => update("password", e.target.value)}
                      placeholder="wisyfinancepassword"
                    />
                  </Field>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="الدولة"
                    required
                    error={fieldErrors.country}
                  >
                    <select
                      value={form.country}
                      onChange={(e) => update("country", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                    >
                      <option value="SA">SA (السعودية)</option>
                      <option value="AE">AE (الإمارات)</option>
                      <option value="KW">KW (الكويت)</option>
                      <option value="QA">QA (قطر)</option>
                      <option value="BH">BH (البحرين)</option>
                      <option value="OM">OM (عُمان)</option>
                    </select>
                  </Field>
                  <Field
                    label="رقم التواصل"
                    required
                    error={fieldErrors.contact_phone}
                  >
                    <Input
                      value={form.contact_phone}
                      onChange={(e) => update("contact_phone", e.target.value)}
                      placeholder="966500000000"
                    />
                  </Field>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-4">
                    <Field
                      label="نوع عمل المنصة"
                      required
                      error={fieldErrors.business_type}
                    >
                      <select
                        value={form.business_type}
                        onChange={(e) => updateBusinessType(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                      >
                        <option value="">اختر نوع عمل المنصة</option>
                        {BUSINESS_TYPE_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    {form.business_type === "OTHER" ? (
                      <Field
                        label="اسم القطاع"
                        required
                        error={fieldErrors.custom_business_type}
                      >
                        <Input
                          value={form.custom_business_type}
                          onChange={(e) =>
                            update("custom_business_type", e.target.value)
                          }
                          placeholder="أدخل اسم القطاع"
                          aria-invalid={Boolean(
                            fieldErrors.custom_business_type?.length
                          )}
                        />
                      </Field>
                    ) : null}
                  </div>
                  <Field
                    label="وصف المنصة"
                    required
                    error={fieldErrors.platform_description}
                  >
                    <Input
                      value={form.platform_description}
                      onChange={(e) =>
                        update(
                          "platform_description",
                          e.target.value.slice(0, PLATFORM_DESC_MAX)
                        )
                      }
                      maxLength={PLATFORM_DESC_MAX}
                      placeholder="A crypto trading app"
                      aria-invalid={Boolean(fieldErrors.platform_description?.length)}
                    />
                    <div className="mt-1 flex justify-between gap-2 text-xs text-slate-500">
                      <span>مثال: منصة Rose — كريبتو — وصف قصير للتطبيق</span>
                      <span aria-live="polite">
                        {form.platform_description.length}/{PLATFORM_DESC_MAX}
                      </span>
                    </div>
                  </Field>
                </div>
              </div>

              {/* 2. Business Scope & Estimates (UI-only) */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">
                  نطاق العمل والتقديرات
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="حجم التداول الشهري المتوقع (تقريبي)">
                    <select
                      value={form.monthly_trading_volume}
                      onChange={(e) => update("monthly_trading_volume", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                    >
                      <option value="">اختر النطاق</option>
                      <option value="أقل من 1,000,000">أقل من 1,000,000</option>
                      <option value="1,000,000 – 5,000,000">1,000,000 – 5,000,000</option>
                      <option value="5,000,000 – 20,000,000">5,000,000 – 20,000,000</option>
                      <option value="20,000,000 – 100,000,000">20,000,000 – 100,000,000</option>
                      <option value="أكثر من 100,000,000">أكثر من 100,000,000</option>
                    </select>
                  </Field>
                  <Field label="قيمة تمويل متوقعة/شهر">
                    <select
                      value={form.monthly_funding_value}
                      onChange={(e) => update("monthly_funding_value", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                    >
                      <option value="">اختر النطاق</option>
                      <option value="أقل من 500,000">أقل من 500,000</option>
                      <option value="500,000 – 2,000,000">500,000 – 2,000,000</option>
                      <option value="2,000,000 – 10,000,000">2,000,000 – 10,000,000</option>
                      <option value="10,000,000 – 50,000,000">10,000,000 – 50,000,000</option>
                      <option value="أكثر من 50,000,000">أكثر من 50,000,000</option>
                    </select>
                  </Field>
                </div>
                <Field label="الأسواق المدعومة">
                  <div className="relative" ref={marketsDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setMarketsDropdownOpen(!marketsDropdownOpen)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 text-right flex items-center justify-between"
                    >
                      <span className="text-slate-400">
                        {(form.supported_markets as string[]).length > 0
                          ? (form.supported_markets as string[])
                              .map((c) => marketLabelAr(c))
                              .join("، ")
                          : "اختر الأسواق"}
                      </span>
                      <svg
                        className={`w-4 h-4 transition-transform ${
                          marketsDropdownOpen ? "rotate-180" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>
                    {marketsDropdownOpen && (
                      <div className="absolute z-10 w-full mt-1 rounded-xl border border-slate-200 bg-white shadow-lg">
                        {SUPPORTED_MARKET_OPTIONS.map(({ code, labelAr }) => (
                          <label
                            key={code}
                            className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={(form.supported_markets as string[]).includes(code)}
                              onChange={(e) => {
                                const markets = form.supported_markets as string[];
                                if (e.target.checked) {
                                  setForm((p) => ({
                                    ...p,
                                    supported_markets: [...markets, code],
                                  }));
                                } else {
                                  setForm((p) => ({
                                    ...p,
                                    supported_markets: markets.filter((m) => m !== code),
                                  }));
                                }
                              }}
                              className="rounded border-slate-300 text-[#1677ff] focus:ring-[#1677ff]"
                            />
                            <span className="text-sm text-slate-700">{labelAr}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </Field>
              </div>

              {/* 3. Technical Integration (UI-only) */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">
                  التكامل التقني
                </h3>
                <Field label="طريقة الربط">
                  <select
                    value={form.integration_method}
                    onChange={(e) =>
                      update("integration_method", e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                  >
                    <option value="OAUTH_WEBHOOKS">OAuth + Webhooks</option>
                    <option value="API_ONLY">API فقط</option>
                  </select>
                </Field>
                <Field label="Callback URL">
                  <Input
                    type="url"
                    value={form.callback_url}
                    onChange={(e) => update("callback_url", e.target.value)}
                    placeholder="https://example.com/oauth/callback"
                  />
                </Field>
                <Field label="Webhook URL">
                  <Input
                    type="url"
                    value={form.webhook_url}
                    onChange={(e) => update("webhook_url", e.target.value)}
                    placeholder="https://example.com/webhooks/wisyfinance"
                  />
                </Field>
                <Field label="IP Allowlist">
                  <Input
                    value={form.ip_allowlist}
                    onChange={(e) => update("ip_allowlist", e.target.value)}
                    placeholder="192.168.1.1, 10.0.0.1"
                  />
                </Field>
              </div>

              {/* 4. Branding & Settlement */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">
                  العلامة التجارية والتسويات
                </h3>
                <div>
                  <Field
                    label="اللون الرئيسي (HEX)"
                    required
                    error={fieldErrors.primary_color_hex}
                  >
                    <div className="flex gap-2">
                      <Input
                        value={form.primary_color_hex}
                        onChange={(e) =>
                          update("primary_color_hex", e.target.value)
                        }
                        placeholder="#111827"
                      />
                      <div
                        className="w-12 h-10 rounded border border-slate-200"
                        style={{ backgroundColor: form.primary_color_hex }}
                      />
                    </div>
                    {!hexOk && form.primary_color_hex && (
                      <p className="mt-1 text-xs text-red-600">
                        صيغة اللون يجب أن تكون مثل: #111827
                      </p>
                    )}
                  </Field>
                  <Field
                    label="رابط موقع المنصة"
                    required
                    error={fieldErrors.website_url}
                  >
                    <Input
                      type="url"
                      value={form.website_url}
                      onChange={(e) => update("website_url", e.target.value)}
                      placeholder="https://example.com"
                    />
                  </Field>
                  <Field label="السجل التجاري (CR)" required error={fieldErrors.cr_number}>
                    <Input
                      value={form.cr_number}
                      onChange={(e) => update("cr_number", e.target.value)}
                      placeholder="1010123456"
                    />
                  </Field>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="حساب التسويات/IBAN">
                    <Input
                      value={form.settlement_account}
                      onChange={(e) => update("settlement_account", e.target.value)}
                      placeholder="SA1234567890123456789012"
                    />
                  </Field>
                  <Field label="اسم البنك">
                    <Input
                      value={form.bank_name}
                      onChange={(e) => update("bank_name", e.target.value)}
                      placeholder=" "
                    />
                  </Field>
                </div>
                <Field label="دورة التسوية">
                  <select
                    value={form.settlement_cycle}
                    onChange={(e) => update("settlement_cycle", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                  >
                    <option value="DAILY">يومي</option>
                    <option value="WEEKLY">أسبوعي</option>
                    <option value="MONTHLY">شهري</option>
                  </select>
                </Field>
              </div>

              {/* 4. Legal acceptance */}
              <div className="scroll-mt-6 border-t border-stone-100 pt-6 md:pt-8">
                <RegistrationLegalCheckboxes
                  variant="partner"
                  acceptTerms={acceptPartnerTerms}
                  acceptPrivacy={acceptPrivacy}
                  onAcceptTerms={(v) => {
                    setAcceptPartnerTerms(v);
                    setLegalAcceptanceError(null);
                    setFieldErrors((p) => ({ ...p, terms_accepted: [] }));
                  }}
                  onAcceptPrivacy={(v) => {
                    setAcceptPrivacy(v);
                    setLegalAcceptanceError(null);
                    setFieldErrors((p) => ({ ...p, privacy_accepted: [] }));
                  }}
                  onOpenDocument={openLegalModal}
                  validationError={
                    legalAcceptanceError ||
                    fieldErrors.terms_accepted?.[0] ||
                    fieldErrors.privacy_accepted?.[0] ||
                    null
                  }
                />
              </div>

              {/* Success Message */}
              {successData && (
                <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                  <div className="font-semibold mb-1">
                    تم استلام طلبك — بانتظار موافقة ويسي فاينانس
                  </div>
                  {successData.id && (
                    <div className="text-xs text-green-700 mt-1">
                      رقم الطلب: {successData.id}
                    </div>
                  )}
                </div>
              )}

              {/* Error Message */}
              {serverDetail && !successData && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  {serverDetail}
                </div>
              )}

              {/* Submit Button */}
              <div className="flex flex-col gap-3 border-t border-stone-100 pt-6 sm:flex-row sm:justify-end sm:pt-7">
                <Button
                  type="submit"
                  disabled={loading || isPending || !legalAcceptanceComplete}
                  className="min-h-11 w-full min-w-[120px] sm:w-auto"
                >
                  {loading
                    ? "جاري الإرسال..."
                    : isPending
                    ? "تم الإرسال"
                    : "إرسال الطلب"}
                </Button>
              </div>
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
