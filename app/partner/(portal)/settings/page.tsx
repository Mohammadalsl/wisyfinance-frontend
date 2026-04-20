"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Input from "@/app/_components/ui/Input";
import Badge from "@/app/_components/ui/Badge";
import { businessTypeLabel } from "@/app/trader/_lib/approvedPlatformUi";
import {
  partnerAuthenticatedFetch,
  clearPartnerTokens,
  loadPartnerIntegration,
} from "../_lib/http";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";

const EMPTY_AR = "غير مضاف";

const BUSINESS_TYPE_OPTIONS = [
  { value: "CRYPTO", label: "كريبتو" },
  { value: "FINTECH", label: "فنتك" },
  { value: "PROPTECH", label: "تقنية عقارية" },
  { value: "OTHER", label: "آخر" },
] as const;

function disp(v: unknown): string {
  if (v == null) return EMPTY_AR;
  if (typeof v === "boolean") return v ? "نعم" : "لا";
  const s = String(v).trim();
  return s ? s : EMPTY_AR;
}

type PartnerProfile = {
  id?: number;
  name?: string;
  display_name?: string;
  official_email?: string;
  contact_phone?: string;
  country?: string;
  primary_color_hex?: string;
  terms_url?: string;
  website_url?: string;
  business_type?: string;
  custom_business_type?: string | null;
  platform_description?: string;
  bank_name?: string | null;
  iban?: string | null;
  status?: string;
  created_at?: string;
  [key: string]: unknown;
};

type PartnerIntegration = {
  auth_type?: string;
  is_active?: boolean;
  api_key_id?: string;
  webhook_url?: string;
  ip_allowlist?: string[] | string | null;
  created_at?: string | null;
  rotated_at?: string | null;
  last_used_at?: string | null;
  [key: string]: unknown;
};

function formatDate(dateString?: string | null) {
  if (!dateString) return EMPTY_AR;
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("ar-SA", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return String(dateString);
  }
}

function getStatusBadge(status?: string) {
  const u = String(status ?? "").toUpperCase();
  if (u === "PENDING") return "بانتظار الموافقة";
  if (u === "APPROVED") return "مفعل";
  return status?.trim() || EMPTY_AR;
}

function validateHexColor(hex: string): boolean {
  return !hex.trim() || /^#[0-9A-Fa-f]{6}$/.test(hex);
}

function validateUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

function validateIban(iban: string): boolean {
  if (!iban.trim()) return true;
  return iban.startsWith("SA") && iban.length >= 20 && iban.length <= 34;
}

function validatePhone(phone: string): boolean {
  if (!phone.trim()) return false;
  return /^[\d+\s]+$/.test(phone);
}

function FieldRow({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="text-xs font-medium text-slate-500 mb-1">{label}</div>
      <div className="text-sm text-slate-900 break-words">{children}</div>
    </div>
  );
}

function normalizeIpAllowlist(raw: PartnerIntegration["ip_allowlist"]): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string" && raw.trim()) {
    try {
      const p = JSON.parse(raw) as unknown;
      if (Array.isArray(p)) return p.map(String);
    } catch {
      return raw.split(/[,\s]+/).filter(Boolean);
    }
  }
  return [];
}

export default function PartnerSettingsPage() {
  const router = useRouter();

  const [partnerAccess, setPartnerAccess] = useState<string | null>(null);
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [integration, setIntegration] = useState<PartnerIntegration | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasRealToken, setHasRealToken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [patchSupported, setPatchSupported] = useState<boolean | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [officialEmail, setOfficialEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [country, setCountry] = useState("SA");
  const [primaryColorHex, setPrimaryColorHex] = useState("");
  const [termsUrl, setTermsUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [customBusinessType, setCustomBusinessType] = useState("");
  const [platformDescription, setPlatformDescription] = useState("");
  const [bankName, setBankName] = useState("");
  const [iban, setIban] = useState("");

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (typeof window === "undefined") return;
    const token = localStorage.getItem("partner_access");

    if (!token) {
      setProfile(null);
      setIntegration(null);
      setDisplayName("");
      setOfficialEmail("");
      setContactPhone("");
      setCountry("SA");
      setPrimaryColorHex("");
      setTermsUrl("");
      setWebsiteUrl("");
      setBusinessType("");
      setCustomBusinessType("");
      setPlatformDescription("");
      setBankName("");
      setIban("");
      setLoading(false);
      setHasRealToken(false);
      setPatchSupported(false);
      return;
    }
    setPartnerAccess(token);
    setHasRealToken(true);
    void loadData(token);
  }, [router]);

  async function loadData(token: string) {
    try {
      setLoading(true);
      const [profileData, integRes] = await Promise.all([
        partnerAuthenticatedFetch("/api/v1/partner/me/", token),
        loadPartnerIntegration(token),
      ]);

      setProfile(profileData && typeof profileData === "object" ? profileData : null);
      if (integRes.ok) {
        const raw = integRes.integration;
        setIntegration(
          raw && typeof raw === "object" && !Array.isArray(raw)
            ? (raw as PartnerIntegration)
            : null
        );
      }

      const p = profileData && typeof profileData === "object" ? (profileData as PartnerProfile) : null;
      if (p) {
        setDisplayName(p.display_name ?? "");
        setOfficialEmail(p.official_email ?? "");
        setContactPhone(p.contact_phone ?? "");
        setCountry(p.country?.trim() ? String(p.country) : "SA");
        setPrimaryColorHex(p.primary_color_hex ?? "");
        setTermsUrl(p.terms_url ?? "");
        setWebsiteUrl(p.website_url ?? "");
        setBusinessType(p.business_type ?? "");
        setCustomBusinessType(
          p.custom_business_type != null ? String(p.custom_business_type) : ""
        );
        setPlatformDescription(p.platform_description ?? "");
        setBankName(p.bank_name != null ? String(p.bank_name) : "");
        setIban(p.iban != null ? String(p.iban) : "");
      }

      setPatchSupported(true);
    } catch (err: any) {
      if (err?.status === 401) {
        clearPartnerTokens();
        router.replace("/partner/login");
      } else {
        setMessage(formatAuthErrorPayload(err?.data, "حدث خطأ في تحميل البيانات"));
        setTimeout(() => setMessage(""), 5000);
      }
    } finally {
      setLoading(false);
    }
  }

  function validateForm(): boolean {
    const errors: Record<string, string> = {};

    if (primaryColorHex && !validateHexColor(primaryColorHex)) {
      errors.primaryColorHex = "يجب أن يكون اللون بصيغة HEX (#RRGGBB)";
    }

    if (termsUrl && !validateUrl(termsUrl)) {
      errors.termsUrl = "يجب أن يكون رابط صحيح";
    }

    if (websiteUrl && !validateUrl(websiteUrl)) {
      errors.websiteUrl = "يجب أن يكون رابط صحيح";
    }

    if (iban && !validateIban(iban)) {
      errors.iban = "يجب أن يبدأ IBAN بـ SA ويحتوي على 20-34 حرف";
    }

    if (!validatePhone(contactPhone)) {
      errors.contactPhone = "يجب أن يحتوي رقم التواصل على أرقام فقط";
    }

    if (businessType === "OTHER" && !customBusinessType.trim()) {
      errors.customBusinessType = "هذا الحقل مطلوب";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSave() {
    if (!partnerAccess || !hasRealToken || !patchSupported) return;

    if (!validateForm()) {
      setMessage("يرجى تصحيح الأخطاء في النموذج");
      return;
    }

    setSaving(true);
    setMessage("");
    setValidationErrors({});

    try {
      await partnerAuthenticatedFetch("/api/v1/partner/me/", partnerAccess, {
        method: "PATCH",
        body: JSON.stringify({
          display_name: displayName,
          official_email: officialEmail,
          contact_phone: contactPhone,
          country: country,
          primary_color_hex: primaryColorHex || undefined,
          terms_url: termsUrl.trim() || undefined,
          website_url: websiteUrl.trim() || undefined,
          business_type: businessType || undefined,
          custom_business_type:
            businessType === "OTHER" ? customBusinessType.trim() : "",
          platform_description: platformDescription.trim() || undefined,
          bank_name: bankName.trim() || undefined,
          iban: iban.trim() || undefined,
        }),
      });

      setMessage("تم حفظ بيانات الحساب بنجاح");
      await loadData(partnerAccess);
      setTimeout(() => setMessage(""), 3000);
    } catch (err: any) {
      if (err?.status === 401) {
        clearPartnerTokens();
        router.replace("/partner/login");
        return;
      }
      if (err?.status === 404 || err?.status === 405) {
        setPatchSupported(false);
        setMessage("يتطلب API لتعديل البيانات");
      } else {
        setMessage(formatAuthErrorPayload(err?.data, "حدث خطأ في الحفظ"));
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main>
        <div className="p-8 text-center text-slate-600">جاري التحميل...</div>
      </main>
    );
  }

  const isReadOnly = !hasRealToken;
  const isPending = String(profile?.status ?? "").toUpperCase() === "PENDING";
  const canSave = patchSupported !== false && !isReadOnly;
  const ipList = integration ? normalizeIpAllowlist(integration.ip_allowlist) : [];

  return (
    <main>
      <div className="p-6 md:p-8">
        {isPending && (
          <Card className="p-4 mb-6 bg-amber-50 border-amber-200">
            <p className="text-sm text-amber-800">
              بانتظار الموافقة — سيتم تفعيل التكامل تلقائياً بعد الموافقة.
            </p>
          </Card>
        )}

        <div className="mb-8 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold mb-2">الإعدادات</h1>
            <p className="text-slate-600 text-sm">البيانات مأخوذة من الخادم مباشرة</p>
          </div>
          {profile?.status ? <Badge>{getStatusBadge(profile.status)}</Badge> : null}
        </div>

        {message && (
          <div
            className={`p-3 rounded-lg mb-6 text-sm ${
              message.includes("نجاح")
                ? "bg-green-50 text-green-800 border border-green-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            {message}
          </div>
        )}

        {/* Section 1 — معلومات المنصة */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">معلومات المنصة</h2>
          <div className="grid gap-4 md:grid-cols-2 mb-6">
            <FieldRow label="اسم المنصة (القانوني)">
              {disp(profile?.name)}
            </FieldRow>
            <FieldRow label="الحالة">{getStatusBadge(profile?.status)}</FieldRow>
            <FieldRow label="تاريخ الإنشاء">{formatDate(profile?.created_at)}</FieldRow>
            <FieldRow label="نوع النشاط (من الخادم)">
              {profile?.business_type
                ? businessTypeLabel(profile.business_type)
                : EMPTY_AR}
            </FieldRow>
            <FieldRow label="اسم القطاع (من الخادم)">
              {disp(profile?.custom_business_type)}
            </FieldRow>
            <FieldRow label="وصف المنصة (من الخادم)" className="md:col-span-2">
              {disp(profile?.platform_description)}
            </FieldRow>
            <FieldRow label="الموقع الإلكتروني (من الخادم)" className="md:col-span-2">
              {profile?.website_url?.trim() ? (
                <a
                  href={profile.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1677ff] underline break-all"
                >
                  {profile.website_url}
                </a>
              ) : (
                EMPTY_AR
              )}
            </FieldRow>
          </div>

          <h3 className="text-lg font-semibold mb-4 text-slate-800">تعديل بيانات المنصة</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium mb-2">الاسم المعروض</label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                readOnly={isReadOnly}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">نوع النشاط</label>
              <select
                value={businessType}
                onChange={(e) => {
                  const v = e.target.value;
                  setBusinessType(v);
                  if (v !== "OTHER") setCustomBusinessType("");
                  setValidationErrors((p) => ({ ...p, customBusinessType: "" }));
                }}
                disabled={isReadOnly}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 disabled:bg-slate-50"
              >
                <option value="">{EMPTY_AR}</option>
                {BUSINESS_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            {businessType === "OTHER" ? (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">
                  اسم القطاع <span className="text-red-600">*</span>
                </label>
                <Input
                  value={customBusinessType}
                  onChange={(e) => {
                    setCustomBusinessType(e.target.value);
                    setValidationErrors((p) => ({ ...p, customBusinessType: "" }));
                  }}
                  readOnly={isReadOnly}
                />
                {validationErrors.customBusinessType ? (
                  <p className="text-xs text-red-600 mt-1">
                    {validationErrors.customBusinessType}
                  </p>
                ) : null}
              </div>
            ) : null}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">وصف المنصة</label>
              <textarea
                value={platformDescription}
                onChange={(e) => setPlatformDescription(e.target.value)}
                readOnly={isReadOnly}
                rows={4}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 disabled:bg-slate-50 bg-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">الموقع الإلكتروني</label>
              <Input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                readOnly={isReadOnly}
                className="font-mono text-sm"
              />
              {validationErrors.websiteUrl && (
                <p className="text-xs text-red-600 mt-1">{validationErrors.websiteUrl}</p>
              )}
            </div>
          </div>
        </Card>

        {/* Section 2 — معلومات التواصل */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-6">معلومات التواصل</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium mb-2">البريد الرسمي</label>
              <Input
                type="email"
                value={officialEmail}
                onChange={(e) => setOfficialEmail(e.target.value)}
                readOnly={isReadOnly}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">رقم الجوال</label>
              <Input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                readOnly={isReadOnly}
              />
              {validationErrors.contactPhone && (
                <p className="text-xs text-red-600 mt-1">{validationErrors.contactPhone}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">الدولة</label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                disabled={isReadOnly}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 disabled:bg-slate-50"
              >
                <option value="SA">السعودية</option>
                <option value="AE">الإمارات</option>
                <option value="KW">الكويت</option>
                <option value="QA">قطر</option>
                <option value="BH">البحرين</option>
                <option value="OM">عمان</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Section 3 — الهوية البصرية */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-6">الهوية البصرية</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium mb-2">اللون الأساسي (HEX)</label>
              <div className="flex gap-2">
                <Input
                  value={primaryColorHex}
                  onChange={(e) => setPrimaryColorHex(e.target.value)}
                  readOnly={isReadOnly}
                  className="font-mono"
                />
                {primaryColorHex && validateHexColor(primaryColorHex) && (
                  <div
                    className="w-12 h-10 rounded border border-slate-200 shrink-0"
                    style={{ backgroundColor: primaryColorHex }}
                  />
                )}
              </div>
              {validationErrors.primaryColorHex && (
                <p className="text-xs text-red-600 mt-1">{validationErrors.primaryColorHex}</p>
              )}
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">رابط الشروط والأحكام</label>
              <Input
                type="url"
                value={termsUrl}
                onChange={(e) => setTermsUrl(e.target.value)}
                readOnly={isReadOnly}
              />
              {validationErrors.termsUrl && (
                <p className="text-xs text-red-600 mt-1">{validationErrors.termsUrl}</p>
              )}
            </div>
          </div>
        </Card>

        {/* Section 4 — المعلومات البنكية */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-6">المعلومات البنكية</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium mb-2">اسم البنك</label>
              <Input
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                readOnly={isReadOnly}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">الآيبان (IBAN)</label>
              <Input
                value={iban}
                onChange={(e) => setIban(e.target.value.toUpperCase())}
                readOnly={isReadOnly}
                className="font-mono"
              />
              {validationErrors.iban && (
                <p className="text-xs text-red-600 mt-1">{validationErrors.iban}</p>
              )}
            </div>
          </div>
        </Card>

        {/* Section 5 — إعدادات التكامل */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-2">إعدادات التكامل</h2>
          <p className="text-xs text-slate-500 mb-6">
            من <code className="font-mono">GET /api/v1/partner/integration/</code> — لا يُعرض أي سر (مفتاح API
            السري أو توقيع الويبهوك).
          </p>
          {!hasRealToken ? (
            <p className="text-sm text-slate-600">{EMPTY_AR} — سجّل الدخول لعرض بيانات التكامل.</p>
          ) : !integration ? (
            <p className="text-sm text-slate-600">
              لا تتوفر بيانات التكامل حالياً (قد يكون الطلب غير مدعوم أو لم يُنشأ تكامل بعد).
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              <FieldRow label="نوع المصادقة">{disp(integration.auth_type)}</FieldRow>
              <FieldRow label="حالة التفعيل">
                {integration.is_active === true ? "مفعّل" : integration.is_active === false ? "غير مفعّل" : EMPTY_AR}
              </FieldRow>
              <FieldRow label="معرّف مفتاح API" className="md:col-span-2">
                <span className="font-mono text-xs break-all">{disp(integration.api_key_id)}</span>
              </FieldRow>
              <FieldRow label="Webhook URL" className="md:col-span-2">
                {integration.webhook_url?.trim() ? (
                  <span className="font-mono text-xs break-all">{integration.webhook_url}</span>
                ) : (
                  EMPTY_AR
                )}
              </FieldRow>
              <FieldRow label="قائمة IP المسموحة" className="md:col-span-2">
                {ipList.length ? (
                  <ul className="list-disc list-inside text-sm space-y-1">
                    {ipList.map((ip) => (
                      <li key={ip} className="font-mono">
                        {ip}
                      </li>
                    ))}
                  </ul>
                ) : (
                  EMPTY_AR
                )}
              </FieldRow>
              <FieldRow label="تاريخ الإنشاء">{formatDate(integration.created_at)}</FieldRow>
              <FieldRow label="تاريخ آخر تدوير">{formatDate(integration.rotated_at)}</FieldRow>
              <FieldRow label="آخر استخدام">{formatDate(integration.last_used_at)}</FieldRow>
            </div>
          )}
        </Card>

        {patchSupported === false && hasRealToken && (
          <Card className="p-4 mb-6 bg-amber-50 border-amber-200">
            <p className="text-sm text-amber-800">يتطلب API لتعديل البيانات</p>
          </Card>
        )}

        <Button
          onClick={handleSave}
          disabled={saving || !canSave}
          className="w-full md:w-auto"
          title={
            isReadOnly
              ? "يتطلب تسجيل الدخول"
              : patchSupported === false
                ? "يتطلب API لتعديل البيانات"
                : ""
          }
        >
          {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
        </Button>
        {isReadOnly && (
          <p className="text-xs text-slate-500 mt-2">يتطلب تسجيل الدخول لتعديل الإعدادات</p>
        )}
      </div>
    </main>
  );
}
