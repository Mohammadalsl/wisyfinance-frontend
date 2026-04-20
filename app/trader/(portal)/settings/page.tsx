"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Input from "@/app/_components/ui/Input";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { readCooldownSeconds } from "@/app/_lib/otpResendCooldown";
import { fetchTraderDevOtpToTerminal, isDevTerminalLogEnabled } from "@/app/_lib/devlog";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { formatInt } from "@/app/_lib/format";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";
import PlatformSelectionDetail from "@/app/trader/_components/PlatformSelectionDetail";
import { fetchApprovedPlatformsCatalog } from "@/app/trader/_lib/fetchApprovedPlatformsCatalog";
import {
  isTradingLinkStatusConnected,
  normalizeTraderTradingLinkList,
  tradingLinkPlatformId,
} from "@/app/trader/_lib/tradingLinkUi";
import {
  APPROVED_PLATFORMS_EMPTY_MESSAGE_AR,
  platformOptionLabel,
  type ApprovedPlatform,
} from "@/app/trader/_lib/approvedPlatformUi";
import {
  formatTraderWalletNumber,
  isTraderNameVerifiedByNafath,
  traderDisplayFullName,
  type TraderMeProfile,
} from "@/app/trader/_lib/traderProfileUi";

type TraderProfile = TraderMeProfile & {
  phone?: string;
  email?: string;
  national_id?: string;
  sector?: string;
  preferred_platform_id?: string;
};

type TradingLink = {
  platform_id?: string;
  platform_name?: string;
  status?: string;
  [key: string]: any;
};

const CHANGE_PHONE_REQUEST_OTP_PATH = "/api/v1/trader/me/change-phone/request-otp/";
const CHANGE_PHONE_VERIFY_OTP_PATH = "/api/v1/trader/me/change-phone/verify-otp/";

/** First string message for a DRF-style field (array or string). */
function drfFieldFirstMessage(data: unknown, field: string): string | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const v = (data as Record<string, unknown>)[field];
  if (Array.isArray(v) && v.length) return String(v[0]);
  if (typeof v === "string" && v.trim()) return v.trim();
  return null;
}

const mockProfile: TraderProfile = {
  first_name: "مشعل",
  last_name: "العمري",
  name: "مشعل العمري",
  phone: "0501234567",
  email: "",
  national_id: "1234567890",
  sector: "PRIVATE",
  preferred_platform_id: "",
  nafath_verified: false,
  name_verified_by_nafath: false,
  wallet_number: "WF-WLT-10001",
  profile_source: "registration",
};

const sidebarLinks = [
  { href: "/trader/home", label: "الصفحة الرئيسة" },
  { href: "/trader/funding", label: "التمويل" },
  { href: "/trader/settings", label: "الإعدادات" },
];

const settingsSections = [
  { id: "profile", label: "الملف الشخصي" },
  { id: "security", label: "الأمان والدخول" },
  { id: "preferences", label: "التفضيلات" },
  { id: "notifications", label: "الإشعارات" },
  { id: "platforms", label: "المنصات المربوطة" },
  { id: "danger", label: "منطقة خطِرة" },
];

export default function TraderSettingsPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [tradingLinks, setTradingLinks] = useState<TradingLink[]>([]);
  const [isDevMode, setIsDevMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [activeSection, setActiveSection] = useState("profile");
  const [showCloseAccountModal, setShowCloseAccountModal] = useState(false);
  const [approvedPlatforms, setApprovedPlatforms] = useState<ApprovedPlatform[]>([]);
  const [notifications, setNotifications] = useState({
    installmentReminders: true,
    fundingOffers: false,
    securityAlerts: true,
  });

  const [formData, setFormData] = useState({
    email: "",
    sector: "PRIVATE",
    preferred_platform_id: "",
    first_name: "",
    last_name: "",
  });

  const selectedApprovedPlatform = useMemo((): ApprovedPlatform | null => {
    const id = formData.preferred_platform_id.trim();
    if (!id) return null;
    return approvedPlatforms.find((p) => String(p.id) === id) ?? null;
  }, [formData.preferred_platform_id, approvedPlatforms]);

  const savedPreferredNotInCatalog = useMemo(() => {
    const id = formData.preferred_platform_id.trim();
    if (!id) return false;
    return !approvedPlatforms.some((p) => String(p.id) === id);
  }, [formData.preferred_platform_id, approvedPlatforms]);

  const preferredPlatformSelectDisabled =
    isDevMode ||
    saving ||
    (approvedPlatforms.length === 0 && !savedPreferredNotInCatalog);

  const [isPhoneChangeOpen, setIsPhoneChangeOpen] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const [newPhoneInput, setNewPhoneInput] = useState("");
  const [pendingNewPhone, setPendingNewPhone] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [newPhoneFieldError, setNewPhoneFieldError] = useState<string | null>(null);
  const [phoneRequestGeneralError, setPhoneRequestGeneralError] = useState<string | null>(null);
  const [phoneOtpError, setPhoneOtpError] = useState<string | null>(null);
  const [phoneOtpResendBanner, setPhoneOtpResendBanner] = useState<string | null>(null);
  const [phoneRequestLoading, setPhoneRequestLoading] = useState(false);
  const [phoneVerifyLoading, setPhoneVerifyLoading] = useState(false);
  const [phoneResendLoading, setPhoneResendLoading] = useState(false);
  const [phoneOtpCooldown, setPhoneOtpCooldown] = useState(0);
  const [phoneChangeSuccess, setPhoneChangeSuccess] = useState(false);

  useEffect(() => {
    if (phoneOtpCooldown <= 0) return;
    const id = window.setInterval(() => {
      setPhoneOtpCooldown((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [phoneOtpCooldown > 0 ? 1 : 0]);

  function resetPhoneChangeFlow() {
    setIsPhoneChangeOpen(false);
    setOtpRequested(false);
    setNewPhoneInput("");
    setPendingNewPhone("");
    setPhoneOtp("");
    setNewPhoneFieldError(null);
    setPhoneRequestGeneralError(null);
    setPhoneOtpError(null);
    setPhoneOtpResendBanner(null);
    setPhoneOtpCooldown(0);
  }

  function openPhoneChange() {
    setIsPhoneChangeOpen(true);
    setOtpRequested(false);
    setNewPhoneFieldError(null);
    setPhoneRequestGeneralError(null);
    setPhoneOtpError(null);
    setPhoneOtpResendBanner(null);
    setPhoneOtp("");
  }

  function backToPhoneEditStep() {
    setOtpRequested(false);
    setPendingNewPhone("");
    setPhoneOtp("");
    setPhoneOtpError(null);
    setPhoneOtpResendBanner(null);
    setPhoneOtpCooldown(0);
  }

  useEffect(() => {
    const tab = searchParams?.get("tab");
    if (tab) {
      setActiveSection(tab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!hasRealToken) {
      let cancelled = false;
      (async () => {
        setIsDevMode(true);
        setLoading(true);
        setProfile(mockProfile);
        setTradingLinks([]);
        const catalog = await fetchApprovedPlatformsCatalog();
        if (cancelled) return;
        setApprovedPlatforms(catalog);
        const pref = String(mockProfile.preferred_platform_id || "").trim();
        const validPref = pref && catalog.some((p) => String(p.id) === pref) ? pref : "";
        setFormData({
          email: mockProfile.email || "",
          sector: mockProfile.sector || "PRIVATE",
          preferred_platform_id: validPref,
          first_name: mockProfile.first_name || "",
          last_name: mockProfile.last_name || "",
        });
        setLoading(false);
      })();
      return () => {
        cancelled = true;
      };
    }
    const t = getTraderToken();
    if (!t) {
      setLoading(false);
      return;
    }
    setToken(t);
    setIsDevMode(false);
    loadData(t);
  }, [router, hasRealToken]);

  async function loadData(t: string) {
    try {
      setLoading(true);
      const [profileData, linksData] = await Promise.all([
        authenticatedFetch("/api/v1/trader/me/", t),
        authenticatedFetch("/api/v1/trader/trading-link/", t).catch(() => []),
      ]);
      setProfile(profileData);
      setTradingLinks(normalizeTraderTradingLinkList(linksData) as TradingLink[]);
      setFormData({
        email: profileData.email || "",
        sector: profileData.sector || "PRIVATE",
        preferred_platform_id: String(profileData.preferred_platform_id || ""),
        first_name: String(profileData.first_name ?? "").trim(),
        last_name: String(profileData.last_name ?? "").trim(),
      });

      setApprovedPlatforms(await fetchApprovedPlatformsCatalog(t));
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.replace("/trader/login");
      } else {
        setError(formatAuthErrorPayload(err?.data, "حدث خطأ في تحميل البيانات"));
      }
    } finally {
      setLoading(false);
    }
  }

  async function handlePhoneRequestOtp(e?: React.FormEvent) {
    e?.preventDefault();
    if (isDevMode || !token) return;
    const trimmed = newPhoneInput.trim();
    setNewPhoneFieldError(null);
    setPhoneRequestGeneralError(null);
    setPhoneOtpError(null);
    setPhoneOtpResendBanner(null);
    if (!trimmed) {
      setNewPhoneFieldError("يرجى إدخال رقم الجوال الجديد.");
      return;
    }
    const currentDigits = profile?.phone != null ? formatInt(String(profile.phone)) : "";
    const newDigits = formatInt(trimmed);
    if (currentDigits && newDigits === currentDigits) {
      setNewPhoneFieldError("رقم الجوال الجديد مطابق للرقم الحالي.");
      return;
    }
    setPhoneRequestLoading(true);
    try {
      const data = await authenticatedFetch(CHANGE_PHONE_REQUEST_OTP_PATH, token, {
        method: "POST",
        body: JSON.stringify({ new_phone: trimmed }),
      });
      setPendingNewPhone(trimmed);
      setOtpRequested(true);
      setPhoneOtp("");
      const detail =
        data &&
        typeof data === "object" &&
        !Array.isArray(data) &&
        typeof (data as { detail?: unknown }).detail === "string"
          ? String((data as { detail: string }).detail).trim()
          : "";
      if (detail) setPhoneOtpResendBanner(detail);
      if (isDevTerminalLogEnabled()) void fetchTraderDevOtpToTerminal(trimmed);
    } catch (err: any) {
      if (err?.status === 401) {
        router.replace("/trader/login");
        return;
      }
      const data = err?.data;
      const fieldMsg =
        drfFieldFirstMessage(data, "new_phone") || drfFieldFirstMessage(data, "phone");
      if (fieldMsg) setNewPhoneFieldError(fieldMsg);
      else {
        setPhoneRequestGeneralError(
          formatAuthErrorPayload(data, "تعذر إرسال رمز التحقق")
        );
      }
    } finally {
      setPhoneRequestLoading(false);
    }
  }

  async function handlePhoneVerifyOtp(e?: React.FormEvent) {
    e?.preventDefault();
    if (isDevMode || !token || !pendingNewPhone.trim()) return;
    setPhoneOtpError(null);
    setPhoneOtpResendBanner(null);
    if (!phoneOtp.trim()) {
      setPhoneOtpError("يرجى إدخال رمز التحقق.");
      return;
    }
    setPhoneVerifyLoading(true);
    try {
      await authenticatedFetch(CHANGE_PHONE_VERIFY_OTP_PATH, token, {
        method: "POST",
        body: JSON.stringify({
          new_phone: pendingNewPhone.trim(),
          otp: phoneOtp.trim(),
        }),
      });
      await loadData(token);
      resetPhoneChangeFlow();
      setPhoneChangeSuccess(true);
      window.setTimeout(() => setPhoneChangeSuccess(false), 4000);
    } catch (err: any) {
      if (err?.status === 401) {
        router.replace("/trader/login");
        return;
      }
      const data = err?.data;
      const otpMsg = drfFieldFirstMessage(data, "otp");
      const npMsg =
        drfFieldFirstMessage(data, "new_phone") || drfFieldFirstMessage(data, "phone");
      if (otpMsg) setPhoneOtpError(otpMsg);
      else if (npMsg) setPhoneOtpError(npMsg);
      else {
        setPhoneOtpError(formatAuthErrorPayload(data, "رمز غير صحيح"));
      }
    } finally {
      setPhoneVerifyLoading(false);
    }
  }

  async function handlePhoneResendOtp() {
    if (isDevMode || !token || !pendingNewPhone.trim()) return;
    setPhoneOtpError(null);
    setPhoneOtpResendBanner(null);
    setPhoneResendLoading(true);
    try {
      const data = await authenticatedFetch(CHANGE_PHONE_REQUEST_OTP_PATH, token, {
        method: "POST",
        body: JSON.stringify({ new_phone: pendingNewPhone.trim() }),
      });
      const cd = readCooldownSeconds(data);
      if (cd != null) setPhoneOtpCooldown(cd);
      const detail =
        data &&
        typeof data === "object" &&
        !Array.isArray(data) &&
        typeof (data as { detail?: unknown }).detail === "string"
          ? String((data as { detail: string }).detail).trim()
          : "";
      setPhoneOtpResendBanner(detail || "تم إعادة إرسال رمز التحقق.");
      if (isDevTerminalLogEnabled()) void fetchTraderDevOtpToTerminal(pendingNewPhone.trim());
    } catch (err: any) {
      if (err?.status === 401) {
        router.replace("/trader/login");
        return;
      }
      const cd = readCooldownSeconds(err?.data);
      if (cd != null) setPhoneOtpCooldown(cd);
      const data = err?.data;
      const fieldMsg =
        drfFieldFirstMessage(data, "new_phone") || drfFieldFirstMessage(data, "phone");
      if (fieldMsg) setPhoneOtpError(fieldMsg);
      else {
        setPhoneOtpError(
          formatAuthErrorPayload(data, "تعذر إعادة إرسال الرمز")
        );
      }
    } finally {
      setPhoneResendLoading(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();

    if (isDevMode) {
      setError("متاح بعد تسجيل الدخول");
      return;
    }

    if (!token) return;

    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const payload: any = {
        sector: formData.sector,
      };

      if (formData.preferred_platform_id) {
        payload.preferred_platform_id = Number(formData.preferred_platform_id);
      }

      if (formData.email.trim()) {
        payload.email = formData.email.trim();
      }

      if (!isTraderNameVerifiedByNafath(profile)) {
        payload.first_name = formData.first_name.trim();
        payload.last_name = formData.last_name.trim();
      }

      await authenticatedFetch("/api/v1/trader/me/", token, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      setSuccess(true);
      await loadData(token);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.push("/trader/login");
      } else if (err?.status === 400) {
        setError(formatAuthErrorPayload(err?.data, "بيانات غير صحيحة"));
      } else {
        setError(formatAuthErrorPayload(err?.data, "حدث خطأ في حفظ البيانات"));
      }
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    clearTraderTokens();
    router.push("/trader/login");
  }

  function maskNationalId(id?: string): string {
    if (!id) return "—";
    const idStr = formatInt(id);
    if (idStr.length <= 4) return idStr;
    return "****" + idStr.slice(-4);
  }

  function maskPhone(phone?: string): string {
    if (!phone) return "—";
    const phoneStr = formatInt(phone);
    if (phoneStr.length <= 4) return phoneStr;
    return phoneStr.slice(0, 3) + "****" + phoneStr.slice(-2);
  }

  if (loading && !isDevMode) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800">
      <Container className="py-8">
        <div className="flex gap-8">
          {/* Sidebar */}
          <aside className="hidden md:block w-64 flex-shrink-0">
            <Card className="p-4">
              <nav className="space-y-1">
                {sidebarLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`block px-4 py-2 rounded-xl text-sm font-medium transition-colors border ${
                      pathname === link.href
                        ? "bg-[#1677ff]/10 text-[#1677ff] border-[#1677ff]/20"
                        : "text-slate-600 border-transparent hover:bg-white hover:border-slate-200 hover:text-slate-900"
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </Card>
          </aside>

          {/* Main Content */}
          <div className="flex-1">
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2 text-slate-800">الإعدادات</h1>
              <p className="text-slate-600">إدارة إعدادات حسابك</p>
            </div>

            {/* Sub-nav */}
            <div className="mb-6 border-b border-slate-200">
              <nav className="flex gap-4 overflow-x-auto">
                {settingsSections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                      activeSection === section.id
                        ? "border-[#1677ff] text-[#1677ff]"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {section.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Profile Section */}
            {activeSection === "profile" && (
              <Card className="p-6">
                <h2 className="text-xl font-bold mb-6 text-slate-800">الملف الشخصي</h2>

                {error && (
                  <Card className="p-4 mb-6 bg-red-50 border-red-200">
                    <p className="text-sm text-red-800">{error}</p>
                  </Card>
                )}

                {success && (
                  <Card className="p-4 mb-6 bg-green-50 border-green-200">
                    <p className="text-sm text-green-800">تم حفظ التغييرات بنجاح</p>
                  </Card>
                )}

                {phoneChangeSuccess && (
                  <Card className="p-4 mb-6 bg-green-50 border-green-200">
                    <p className="text-sm text-green-800">تم تحديث رقم الجوال بنجاح</p>
                  </Card>
                )}

                <form onSubmit={handleSaveProfile} className="space-y-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <label className="block text-sm font-medium text-slate-700">الاسم الظاهر</label>
                      {isTraderNameVerifiedByNafath(profile) ? (
                        <span className="inline-flex items-center rounded-full bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0] px-2 py-0.5 text-[11px] font-medium">
                          الاسم موثّق عبر نفاذ
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 text-[11px] font-medium">
                          اسم غير موثّق بعد
                        </span>
                      )}
                    </div>
                    {isTraderNameVerifiedByNafath(profile) ? (
                      <div className="text-sm font-medium text-slate-800">
                        {traderDisplayFullName(profile)}
                      </div>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="settings-first-name" className="mb-1.5 block text-xs font-medium text-slate-600">
                            الاسم الأول
                          </label>
                          <Input
                            id="settings-first-name"
                            value={formData.first_name}
                            onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                            disabled={isDevMode || saving}
                            title={isDevMode ? "متاح بعد تسجيل الدخول" : undefined}
                          />
                        </div>
                        <div>
                          <label htmlFor="settings-last-name" className="mb-1.5 block text-xs font-medium text-slate-600">
                            اسم العائلة
                          </label>
                          <Input
                            id="settings-last-name"
                            value={formData.last_name}
                            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                            disabled={isDevMode || saving}
                            title={isDevMode ? "متاح بعد تسجيل الدخول" : undefined}
                          />
                        </div>
                      </div>
                    )}
                    {!isTraderNameVerifiedByNafath(profile) ? (
                      <p className="text-[11px] text-slate-500 mt-2">
                        بعد التحقق عبر نفاذ، يُستبدل الاسم بالاسم الرسمي ولا يمكن تعديله من هنا.
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-slate-700">رقم المحفظة</label>
                    <div
                      className="text-sm font-mono tabular-nums text-slate-800 ltr text-right rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                      dir="ltr"
                    >
                      {formatTraderWalletNumber(profile?.wallet_number)}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">يُعرض للمرجعية — لا يمكن تغييره من الواجهة.</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-slate-700">البريد الإلكتروني (اختياري)</label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="you@example.com"
                      disabled={isDevMode || saving}
                      title={isDevMode ? "متاح بعد تسجيل الدخول" : undefined}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-slate-700">الهوية الوطنية</label>
                    <Input
                      type="text"
                      value={maskNationalId(profile?.national_id)}
                      disabled
                      className="bg-slate-100 text-slate-700"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      تُستخدم للتحقق — لا يمكن تعديلها من الواجهة.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-slate-700" htmlFor="trader-settings-current-phone">
                      رقم الجوال الحالي
                    </label>
                    <Input
                      id="trader-settings-current-phone"
                      type="text"
                      value={maskPhone(profile?.phone)}
                      disabled
                      className="bg-slate-100 text-slate-700"
                      readOnly
                      aria-readonly
                    />
                    {!isPhoneChangeOpen ? (
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={openPhoneChange}
                          disabled={isDevMode}
                          title={isDevMode ? "متاح بعد تسجيل الدخول" : undefined}
                          className="text-sm font-medium text-[#1677ff] hover:text-[#0958d9] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-[#1677ff]"
                        >
                          تحديث رقم الجوال
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div
                    className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
                      isPhoneChangeOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      {isPhoneChangeOpen ? (
                        <div className="space-y-3 border-t border-slate-100 pt-4">
                          {!otpRequested ? (
                            <div className="space-y-3">
                              <p className="text-[11px] leading-relaxed text-slate-500">
                                سيتم إرسال رمز تحقق إلى الرقم الجديد
                              </p>
                              {phoneRequestGeneralError ? (
                                <p className="text-xs text-red-600" role="alert">
                                  {phoneRequestGeneralError}
                                </p>
                              ) : null}
                              <div>
                                <label
                                  htmlFor="trader-settings-new-phone"
                                  className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                  رقم الجوال الجديد
                                </label>
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                  <Input
                                    id="trader-settings-new-phone"
                                    type="tel"
                                    inputMode="numeric"
                                    autoComplete="tel"
                                    value={newPhoneInput}
                                    onChange={(e) => {
                                      setNewPhoneInput(e.target.value);
                                      setNewPhoneFieldError(null);
                                      setPhoneRequestGeneralError(null);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        void handlePhoneRequestOtp();
                                      }
                                    }}
                                    placeholder="0501111111"
                                    disabled={isDevMode || phoneRequestLoading}
                                    title={isDevMode ? "متاح بعد تسجيل الدخول" : undefined}
                                    className={`min-w-0 flex-1 ${newPhoneFieldError ? "border-red-300 ring-1 ring-red-200" : ""}`}
                                    aria-invalid={Boolean(newPhoneFieldError)}
                                    aria-describedby={
                                      newPhoneFieldError ? "trader-settings-new-phone-err" : undefined
                                    }
                                  />
                                  <Button
                                    type="button"
                                    className="w-full shrink-0 sm:w-auto"
                                    disabled={isDevMode || phoneRequestLoading}
                                    title={isDevMode ? "متاح بعد تسجيل الدخول" : undefined}
                                    onClick={() => void handlePhoneRequestOtp()}
                                  >
                                    {phoneRequestLoading ? "جاري الإرسال..." : "إرسال رمز التحقق"}
                                  </Button>
                                </div>
                                {newPhoneFieldError ? (
                                  <p id="trader-settings-new-phone-err" className="mt-1 text-xs text-red-600">
                                    {newPhoneFieldError}
                                  </p>
                                ) : null}
                              </div>
                              <button
                                type="button"
                                onClick={() => resetPhoneChangeFlow()}
                                className="text-xs text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                  رقم الجوال الجديد
                                </label>
                                <Input
                                  type="tel"
                                  value={pendingNewPhone}
                                  disabled
                                  className="bg-slate-50 text-slate-700"
                                  readOnly
                                  dir="ltr"
                                />
                              </div>
                              <p className="text-[11px] leading-relaxed text-slate-500">
                                أدخل الرمز المُرسل إلى الرقم أعلاه
                              </p>
                              {phoneOtpResendBanner ? (
                                <p className="text-xs text-green-700">{phoneOtpResendBanner}</p>
                              ) : null}
                              {phoneOtpError ? (
                                <p className="text-xs text-red-600" role="alert">
                                  {phoneOtpError}
                                </p>
                              ) : null}
                              <div>
                                <label
                                  htmlFor="trader-settings-phone-otp"
                                  className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                  رمز التحقق
                                </label>
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                  <Input
                                    id="trader-settings-phone-otp"
                                    value={phoneOtp}
                                    onChange={(e) => {
                                      setPhoneOtp(e.target.value);
                                      setPhoneOtpError(null);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        void handlePhoneVerifyOtp();
                                      }
                                    }}
                                    placeholder="123456"
                                    autoComplete="one-time-code"
                                    disabled={phoneVerifyLoading}
                                    className="min-w-0 flex-1"
                                    dir="ltr"
                                  />
                                  <Button
                                    type="button"
                                    className="w-full shrink-0 sm:w-auto"
                                    disabled={phoneVerifyLoading}
                                    onClick={() => void handlePhoneVerifyOtp()}
                                  >
                                    {phoneVerifyLoading ? "جاري التحقق..." : "تأكيد التحديث"}
                                  </Button>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                <button
                                  type="button"
                                  onClick={() => void handlePhoneResendOtp()}
                                  disabled={phoneResendLoading || phoneOtpCooldown > 0}
                                  className="text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
                                >
                                  {phoneResendLoading
                                    ? "جاري الإرسال..."
                                    : phoneOtpCooldown > 0
                                      ? `إعادة إرسال (${phoneOtpCooldown} ث)`
                                      : "إعادة إرسال الرمز"}
                                </button>
                                <button
                                  type="button"
                                  onClick={backToPhoneEditStep}
                                  className="text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline"
                                >
                                  تعديل الرقم
                                </button>
                                <button
                                  type="button"
                                  onClick={() => resetPhoneChangeFlow()}
                                  className="text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline"
                                >
                                  إلغاء
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-slate-700">القطاع</label>
                    <select
                      value={formData.sector}
                      onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                      disabled={isDevMode || saving}
                      className={`w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 ${
                        isDevMode ? "bg-slate-50" : ""
                      }`}
                    >
                      <option value="PRIVATE">خاص</option>
                      <option value="GOVERNMENT">حكومي</option>
                      <option value="STUDENT">طالب</option>
                      <option value="OTHER">أخرى</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-slate-700">المنصة المفضلة</label>
                    <select
                      value={formData.preferred_platform_id}
                      onChange={(e) => setFormData({ ...formData, preferred_platform_id: e.target.value })}
                      disabled={preferredPlatformSelectDisabled}
                      className={`w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 ${
                        preferredPlatformSelectDisabled ? "bg-slate-50" : ""
                      }`}
                      title={
                        preferredPlatformSelectDisabled && !isDevMode && !saving
                          ? APPROVED_PLATFORMS_EMPTY_MESSAGE_AR
                          : undefined
                      }
                    >
                      <option value="">اختر المنصة</option>
                      {savedPreferredNotInCatalog ? (
                        <option value={formData.preferred_platform_id}>
                          منصة محفوظة (غير مدرجة في القائمة الحالية)
                        </option>
                      ) : null}
                      {approvedPlatforms.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {platformOptionLabel(p)}
                        </option>
                      ))}
                    </select>
                    {!isDevMode && approvedPlatforms.length === 0 ? (
                      <p className="text-xs text-slate-600 mt-2" role="status">
                        {APPROVED_PLATFORMS_EMPTY_MESSAGE_AR}
                        {savedPreferredNotInCatalog
                          ? " يمكنك الإبقاء على التفضيل المحفوظ أو مسحه."
                          : ""}
                      </p>
                    ) : null}
                    <PlatformSelectionDetail platform={selectedApprovedPlatform} />
                  </div>

                  <Button
                    type="submit"
                    disabled={isDevMode || saving}
                    className="w-full md:w-auto"
                    title={isDevMode ? "متاح بعد تسجيل الدخول" : undefined}
                  >
                    {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
                  </Button>
                </form>
              </Card>
            )}

            {/* Security Section */}
            {activeSection === "security" && (
              <div className="space-y-6">
                <Card className="p-6">
                  <h3 className="text-lg font-bold mb-4 text-slate-800">تسجيل الدخول بالهاتف + OTP</h3>
                  <p className="text-slate-600 text-sm">
                    يتم تسجيل الدخول باستخدام رقم الجوال ورمز OTP المرسل عبر SMS أو البريد الإلكتروني.
                  </p>
                </Card>

                <Card className="p-6">
                  <h3 className="text-lg font-bold mb-4 text-slate-800">التحقق عبر نفاذ</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-600 text-sm mb-2">
                        {profile?.nafath_verified ? "تم التحقق من الهوية" : "لم يتم التحقق من الهوية"}
                      </p>
                      {profile?.nafath_verified ? (
                        <span className="inline-flex items-center rounded-full bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0] px-3 py-1 text-xs font-medium">
                          موثق
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] px-3 py-1 text-xs font-medium">
                          غير موثق
                        </span>
                      )}
                    </div>
                    {!profile?.nafath_verified && (
                      <Link href="/trader/nafath">
                        <Button variant="primary">ربط نفاذ</Button>
                      </Link>
                    )}
                  </div>
                </Card>

                <Card className="p-6">
                  <h3 className="text-lg font-bold mb-4 text-slate-800">الجلسة الحالية</h3>
                  <div className="flex gap-3">
                    <Button variant="secondary" onClick={handleLogout}>
                      تسجيل الخروج
                    </Button>
                    <Button variant="secondary" disabled title="غير متاح حالياً">
                      تسجيل الخروج من جميع الأجهزة
                    </Button>
                  </div>
                </Card>
              </div>
            )}

            {/* Preferences Section */}
            {activeSection === "preferences" && (
              <Card className="p-6">
                <h2 className="text-xl font-bold mb-6 text-slate-800">التفضيلات</h2>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-slate-700">المظهر</label>
                    <select
                      disabled
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    >
                      <option>فاتح</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-slate-700">اللغة</label>
                    <select
                      disabled
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    >
                      <option>العربية</option>
                      <option disabled>English</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-slate-700">القطاع</label>
                    <select
                      value={formData.sector}
                      onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                      disabled={isDevMode || saving}
                      className={`w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 ${
                        isDevMode ? "bg-slate-50" : ""
                      }`}
                    >
                      <option value="PRIVATE">خاص</option>
                      <option value="GOVERNMENT">حكومي</option>
                      <option value="STUDENT">طالب</option>
                      <option value="OTHER">أخرى</option>
                    </select>
                  </div>
                </div>
              </Card>
            )}

            {/* Notifications Section */}
            {activeSection === "notifications" && (
              <Card className="p-6">
                <h2 className="text-xl font-bold mb-6 text-slate-800">الإشعارات</h2>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
                    <div>
                      <div className="font-medium mb-1 text-slate-800">تذكير بالأقساط المستحقة</div>
                      <div className="text-sm text-slate-600">تلقي تذكيرات عند اقتراب موعد استحقاق الأقساط</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifications.installmentReminders}
                        onChange={(e) =>
                          setNotifications({ ...notifications, installmentReminders: e.target.checked })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#1677ff]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1677ff]"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
                    <div>
                      <div className="font-medium mb-1 text-slate-800">عروض وفرص تمويل</div>
                      <div className="text-sm text-slate-600">تلقي إشعارات عن عروض تمويل جديدة</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifications.fundingOffers}
                        onChange={(e) =>
                          setNotifications({ ...notifications, fundingOffers: e.target.checked })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#1677ff]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1677ff]"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
                    <div>
                      <div className="font-medium mb-1 text-slate-800">تنبيهات الأمان وتغييرات الحساب</div>
                      <div className="text-sm text-slate-600">تلقي إشعارات عن تغييرات مهمة في الحساب</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifications.securityAlerts}
                        onChange={(e) =>
                          setNotifications({ ...notifications, securityAlerts: e.target.checked })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#1677ff]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1677ff]"></div>
                    </label>
                  </div>
                </div>
              </Card>
            )}

            {/* Linked Platforms Section */}
            {activeSection === "platforms" && (
              <div className="space-y-4">
                {tradingLinks.length === 0 ? (
                  <Card className="p-6">
                    <p className="text-slate-600 text-center">لا توجد منصات مربوطة</p>
                  </Card>
                ) : (
                  tradingLinks.map((link, idx) => {
                    const pid = tradingLinkPlatformId(link);
                    const platform = approvedPlatforms.find((p) => String(p.id) === pid);
                    const linkLabel = platform ? platformOptionLabel(platform) : link.platform_name || "منصة";
                    const connected = isTradingLinkStatusConnected(link.status);
                    const key = String(
                      link.id != null && String(link.id).trim() !== ""
                        ? link.id
                        : pid || `${link.platform_name ?? "platform"}-${idx}`
                    );

                    return (
                      <Card key={key} className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-[#1677ff] text-white flex items-center justify-center font-bold text-lg">
                              {linkLabel[0] || "?"}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-800">{linkLabel}</div>
                              {connected ? (
                                <span className="inline-flex items-center rounded-full bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0] px-3 py-1 text-xs font-medium mt-1">
                                  متصل
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-600 border border-slate-200 px-3 py-1 text-xs font-medium mt-1">
                                  غير متصل
                                </span>
                              )}
                            </div>
                          </div>
                          <Link href="/trader/platforms">
                            <Button variant={connected ? "secondary" : "primary"}>
                              {connected ? "إدارة الربط" : "ربط الآن"}
                            </Button>
                          </Link>
                        </div>
                      </Card>
                    );
                  })
                )}
              </div>
            )}

            {/* Danger Zone Section */}
            {activeSection === "danger" && (
              <Card className="p-6 border-red-200">
                <h2 className="text-xl font-bold mb-4 text-red-600">منطقة خطِرة</h2>
                <p className="text-slate-600 mb-6">
                  إغلاق الحساب سيؤدي إلى تعطيل الوصول ومسح بيانات الجلسة محليًا. الإجراء الفعلي يتم عبر الدعم.
                </p>
                <Button
                  variant="secondary"
                  onClick={() => setShowCloseAccountModal(true)}
                  className="border-red-300 text-red-600 hover:bg-red-50"
                >
                  طلب إغلاق الحساب
                </Button>
              </Card>
            )}

            {/* Footer */}
            <div className="mt-12 text-center text-sm text-slate-600 py-6">
              © 2025 WisyFinance
            </div>
          </div>
        </div>
      </Container>

      {/* Close Account Modal */}
      {showCloseAccountModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4 text-slate-800">طلب إغلاق الحساب</h3>
            <p className="text-slate-600 mb-6">
              لإغلاق حسابك، يرجى التواصل مع فريق الدعم. سيتم معالجة طلبك خلال 24-48 ساعة.
            </p>
            <div className="flex gap-3">
              <Button
                variant="primary"
                onClick={() => {
                  setShowCloseAccountModal(false);
                  // In real app, this would open support chat or email
                }}
                className="flex-1"
              >
                تواصل مع الدعم
              </Button>
              <Button
                variant="secondary"
                onClick={() => setShowCloseAccountModal(false)}
                className="flex-1"
              >
                إلغاء
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
