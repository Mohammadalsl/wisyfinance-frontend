"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Input from "@/app/_components/ui/Input";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { mapFundingStatus } from "@/app/trader/_lib/status";
import { formatInt, formatMoneySAR } from "@/app/trader/_lib/format";
import { CONFIG_PATH } from "@/app/_lib/paths";
import { fetchPublicJson } from "@/app/_lib/publicApi";
import { computeFundingInstallmentBreakdown } from "@/app/_lib/fundingFinance";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";
import {
  extractApiFieldErrors,
  fundingInstallmentsCountOptions,
  fundingRequestErrorMessage,
} from "@/app/trader/_lib/fundingApiErrors";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import PlatformSelectionDetail from "@/app/trader/_components/PlatformSelectionDetail";
import { fetchApprovedPlatformsCatalog } from "@/app/trader/_lib/fetchApprovedPlatformsCatalog";
import {
  isTradingLinkStatusConnected,
  normalizeTraderTradingLinkList,
} from "@/app/trader/_lib/tradingLinkUi";
import {
  approvedPlatformsForConnectedLinks,
  platformOptionLabel,
  type ApprovedPlatform,
} from "@/app/trader/_lib/approvedPlatformUi";
type TraderProfile = {
  nafath_verified?: boolean;
  preferred_platform_id?: string;
  [key: string]: any;
};

type TradingLink = {
  platform_id?: string;
  platform_name?: string;
  status?: string;
  [key: string]: any;
};

type FundingRequest = {
  id?: string;
  reference_code?: string;
  platform_id?: string;
  platform_name?: string;
  amount?: string;
  status?: string;
  created_at?: string;
  platform_txn_id?: string;
  disbursed_at?: string;
  reason?: string;
  installments_count?: number | string;
  service_fee_pct?: number | string;
  service_fee_amount?: number | string;
  total_payable?: number | string;
  installment_amount?: number | string;
  [key: string]: any;
};

function formatDate(dateString?: string) {
  if (!dateString) return "—";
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
    return dateString;
  }
}

export default function TraderFundingPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") || "request";
  
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [tradingLinks, setTradingLinks] = useState<TradingLink[]>([]);
  const [approvedPlatforms, setApprovedPlatforms] = useState<ApprovedPlatform[]>([]);
  const [requests, setRequests] = useState<FundingRequest[]>([]);
  const [isDevMode, setIsDevMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);
  const [createResult, setCreateResult] = useState<Record<string, unknown> | null>(null);
  const [minAmount, setMinAmount] = useState(500);
  const [serviceFeePct, setServiceFeePct] = useState(2);
  const [selectedRequest, setSelectedRequest] = useState<FundingRequest | null>(null);
  const [showDetailDrawer, setShowDetailDrawer] = useState(false);
  
  // Calculator state
  const [calculatorAmount, setCalculatorAmount] = useState<string>("");
  const [calculatorInstallments, setCalculatorInstallments] = useState<number>(1);

  const [formData, setFormData] = useState({
    platform_id: "",
    amount: "",
    reason: "",
    installments_count: "1",
  });

  useEffect(() => {
    (async () => {
      const { data } = await fetchPublicJson<{
        trader?: { min_amount?: string; service_fee_percent?: string };
      }>(CONFIG_PATH, "/api/config");
      const m = parseFloat(String(data?.trader?.min_amount ?? "500"));
      if (Number.isFinite(m) && m > 0) setMinAmount(m);
      const svc = parseFloat(String(data?.trader?.service_fee_percent ?? "2"));
      if (Number.isFinite(svc) && svc >= 0) setServiceFeePct(svc);
    })();
  }, []);

  useEffect(() => {
    if (!hasRealToken) {
      let cancelled = false;
      (async () => {
        setIsDevMode(true);
        setLoading(true);
        setProfile({ nafath_verified: false, preferred_platform_id: "" });
        setTradingLinks([]);
        setRequests([]);
        const catalog = await fetchApprovedPlatformsCatalog();
        if (cancelled) return;
        setApprovedPlatforms(catalog);
        setFormData((prev) => ({ ...prev, platform_id: "" }));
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
      const [profileData, linksData, requestsData, catalog] = await Promise.all([
        authenticatedFetch("/api/v1/trader/me/", t),
        authenticatedFetch("/api/v1/trader/trading-link/", t).catch(() => []),
        authenticatedFetch("/api/v1/trader/funding/requests/", t).catch(() => []),
        fetchApprovedPlatformsCatalog(t),
      ]);
      setProfile(profileData);
      const links = normalizeTraderTradingLinkList(linksData);
      setTradingLinks(links as TradingLink[]);
      setRequests(Array.isArray(requestsData) ? requestsData : []);
      setApprovedPlatforms(catalog);
      const fundingChoices = approvedPlatformsForConnectedLinks(links, catalog);
      const pref = profileData?.preferred_platform_id?.toString()?.trim();
      setFormData((prev) => {
        let nextId = "";
        if (pref && fundingChoices.some((p) => String(p.id) === pref)) {
          nextId = pref;
        } else if (
          prev.platform_id &&
          fundingChoices.some((p) => String(p.id) === prev.platform_id)
        ) {
          nextId = prev.platform_id;
        } else if (fundingChoices.length === 1) {
          nextId = String(fundingChoices[0].id);
        }
        return { ...prev, platform_id: nextId };
      });
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.replace("/trader/login");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (isDevMode) {
      setFieldErrors({});
      setError("متاح بعد تسجيل الدخول");
      return;
    }

    if (!token) return;

    const amountValue = parseFloat(formData.amount);
    if (isNaN(amountValue) || amountValue < minAmount || amountValue > 500000) {
      setFieldErrors({});
      setError(`المبلغ يجب أن يكون بين ${minAmount} و 500000 ريال`);
      return;
    }

    if (!formData.platform_id) {
      setFieldErrors({});
      setError("يرجى اختيار منصة");
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    setSuccess(false);

    const installmentsCount = parseInt(formData.installments_count, 10);
    if (
      !Number.isFinite(installmentsCount) ||
      !fundingInstallmentsCountOptions().includes(installmentsCount)
    ) {
      setFieldErrors({ installments_count: "اختر عدد الأقساط بشكل صحيح" });
      setSubmitting(false);
      return;
    }

    try {
      const created = await authenticatedFetch("/api/v1/trader/funding/requests/", token, {
        method: "POST",
        body: JSON.stringify({
          platform_id: Number(formData.platform_id),
          amount: amountValue.toFixed(2),
          reason: formData.reason.trim() || undefined,
          installments_count: installmentsCount,
        }),
      });

      setCreateResult(
        created && typeof created === "object" && !Array.isArray(created)
          ? (created as Record<string, unknown>)
          : null
      );
      setSuccess(true);
      setFormData({
        platform_id: formData.platform_id,
        amount: "",
        reason: "",
        installments_count: "1",
      });
      setFieldErrors({});
      await loadData(token);
      setTimeout(() => setSuccess(false), 8000);
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.push("/trader/login");
      } else if (err?.status === 403) {
        const hint = formatAuthErrorPayload(err?.data, "").trim().toLowerCase();
        if (hint.includes("nafath")) {
          setError("اربط نفاذ لتفعيل التمويل");
        } else if (hint.includes("connect") || hint.includes("trading platform")) {
          setError("اربط منصة التداول أولاً");
        } else {
          setError(
            formatAuthErrorPayload(err?.data, "غير مصرح لك بإنشاء طلب تمويل")
          );
        }
      } else if (err?.status === 409) {
        setError("لديك طلبات مفتوحة كثيرة — حاول لاحقاً.");
      } else if (err?.status === 400) {
        const fe = extractApiFieldErrors(err?.data);
        setFieldErrors(fe);
        setError(fundingRequestErrorMessage(err?.data, "بيانات غير صحيحة"));
      } else {
        setError("تعذر إرسال الطلب حالياً. حاول لاحقاً.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleRequestClick(request: FundingRequest) {
    setSelectedRequest(request);
    setShowDetailDrawer(true);
  }

  const calculatorPreview = useMemo(() => {
    const p = parseFloat(calculatorAmount);
    if (!Number.isFinite(p) || p < minAmount) return null;
    return computeFundingInstallmentBreakdown(p, serviceFeePct, calculatorInstallments);
  }, [calculatorAmount, minAmount, serviceFeePct, calculatorInstallments]);

  const fundingPlatformChoices = useMemo(
    () => approvedPlatformsForConnectedLinks(tradingLinks, approvedPlatforms),
    [tradingLinks, approvedPlatforms]
  );

  const selectedFundingPlatform = useMemo(() => {
    const id = formData.platform_id.trim();
    if (!id) return null;
    return fundingPlatformChoices.find((p) => String(p.id) === id) ?? null;
  }, [formData.platform_id, fundingPlatformChoices]);

  const nafathVerified = profile?.nafath_verified === true;
  const hasConnectedLink = tradingLinks.some((link) => isTradingLinkStatusConnected(link.status));
  const canRequestFunding = nafathVerified && hasConnectedLink;

  const fundingSelectDisabled =
    isDevMode ||
    !canRequestFunding ||
    submitting ||
    fundingPlatformChoices.length === 0;

  if (loading && !isDevMode) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7FAFF]">
      <Container className="py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">التمويل</h1>
          <p className="text-slate-600">إنشاء طلب تمويل جديد وعرض الطلبات</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 mb-6 border-b border-slate-200">
          <Link
            href="/trader/funding?tab=request"
            className={`px-4 py-2 text-sm font-medium transition-colors relative ${
              activeTab === "request"
                ? "text-[#1677ff] border-b-2 border-[#1677ff]"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            طلب تمويل
          </Link>
          <Link
            href="/trader/funding?tab=calculator"
            className={`px-4 py-2 text-sm font-medium transition-colors relative ${
              activeTab === "calculator"
                ? "text-[#1677ff] border-b-2 border-[#1677ff]"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            حاسبة التمويل
          </Link>
        </div>

        {/* Tab Content */}
        {activeTab === "calculator" ? (
          /* Calculator UI */
          <Card className="p-6">
            <h2 className="text-xl font-bold mb-6">حاسبة التمويل</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2 text-slate-700">
                  المبلغ (ريال سعودي)
                </label>
                <Input
                  type="number"
                  value={calculatorAmount}
                  onChange={(e) => setCalculatorAmount(e.target.value)}
                  placeholder="5000"
                  min={minAmount}
                  step="50"
                  className="font-mono tabular-nums"
                />
                {calculatorAmount && parseFloat(calculatorAmount) < minAmount && (
                  <p className="text-xs text-red-600 mt-1">
                    أقل مبلغ للتمويل هو {formatInt(minAmount)} SAR
                  </p>
                )}
                <p className="text-xs text-slate-500 mt-1 mb-2">
                  الحد الأدنى: {formatInt(minAmount)} ر.س (من إعدادات المنصة)
                </p>
                <div className="flex gap-2 flex-wrap">
                  {[
                    minAmount,
                    minAmount * 2,
                    minAmount * 5,
                    minAmount * 10,
                    minAmount * 20,
                  ]
                    .filter((a) => a <= 100000)
                    .map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setCalculatorAmount(amount.toString())}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                        calculatorAmount === amount.toString()
                          ? "bg-[#1677ff] text-white border-[#1677ff]"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      } font-mono tabular-nums`}
                    >
                      {formatInt(amount)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-slate-700">
                  عدد الدفعات
                </label>
                <select
                  value={calculatorInstallments}
                  onChange={(e) => setCalculatorInstallments(parseInt(e.target.value, 10) || 1)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 font-mono tabular-nums"
                >
                  {fundingInstallmentsCountOptions().map((n) => (
                    <option key={n} value={n}>
                      {formatInt(n)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {calculatorPreview ? (
              <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">مبلغ التمويل (أصل)</span>
                    <span className="text-sm font-bold text-slate-900 font-mono tabular-nums ltr text-right">
                      {formatMoneySAR(String(calculatorPreview.principalAmount))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-sm text-slate-600">
                      رسوم إدارية لمرة واحدة ({String(calculatorPreview.serviceFeePct)}% من الأصل)
                    </span>
                    <span className="text-sm font-medium text-slate-700 font-mono tabular-nums ltr text-right shrink-0">
                      {formatMoneySAR(String(calculatorPreview.oneTimeFeeAmount))}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    لا تُفرض شهرياً ولا تُعد فائدة — تُضاف مرة واحدة إلى المبلغ الأصلي.
                  </p>
                  <div className="border-t border-slate-300 pt-3 mt-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-semibold text-slate-800">الإجمالي المستحق</span>
                      <span className="text-lg font-bold text-slate-900 font-mono tabular-nums ltr text-right">
                        {formatMoneySAR(String(calculatorPreview.totalPayable))}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold text-[#1677ff]">
                        مبلغ كل قسط ({formatInt(calculatorPreview.installmentsCount)} دفعة)
                      </span>
                      <span className="text-xl font-bold text-[#1677ff] font-mono tabular-nums ltr text-right">
                        {formatMoneySAR(String(calculatorPreview.installmentAmount))}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 border border-green-200 px-3 py-1 text-xs font-medium">
                      0% فوائد على الأقساط
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    يُقسَّم الإجمالي المستحق بالتساوي على عدد الأقساط — بدون رسوم إضافية على كل دفعة.
                  </p>
                </div>
              </div>
            ) : null}

            {calculatorPreview ? (
              <div className="mt-6">
                <Link href="/trader/funding?tab=request">
                  <Button variant="primary" className="w-full">
                    طلب تمويل
                  </Button>
                </Link>
              </div>
            ) : null}
          </Card>
        ) : (
          /* Request Form and List */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Funding Request Form */}
            <div>
              <Card className="p-6 mb-6">
                <h2 className="text-xl font-bold mb-6">طلب تمويل جديد</h2>

              {!nafathVerified && (
                <Card className="p-4 mb-4 bg-amber-50 border-amber-200">
                  <p className="text-sm font-semibold text-amber-900">
                    ⚠️ اربط نفاذ لتفعيل التمويل
                  </p>
                </Card>
              )}

              {nafathVerified && !hasConnectedLink && (
                <Card className="p-4 mb-4 bg-amber-50 border-amber-200">
                  <p className="text-sm font-semibold text-amber-900">
                    ⚠️ اربط منصة التداول أولاً
                  </p>
                </Card>
              )}

              {error && (
                <Card className="p-4 mb-4 bg-red-50 border-red-200">
                  <p className="text-sm text-red-800">{error}</p>
                </Card>
              )}

              {success && (
                <Card className="p-4 mb-4 bg-green-50 border-green-200 space-y-2">
                  <p className="text-sm text-green-800 font-semibold">تم إنشاء طلب التمويل</p>
                  {createResult && (
                    <div className="text-xs text-green-900 space-y-1 font-mono tabular-nums ltr text-right">
                      {"reference_code" in createResult && createResult.reference_code != null && (
                        <div>المرجع: {String(createResult.reference_code)}</div>
                      )}
                      {"installments_count" in createResult && createResult.installments_count != null && (
                        <div>عدد الأقساط: {String(createResult.installments_count)}</div>
                      )}
                      {"service_fee_pct" in createResult && createResult.service_fee_pct != null && (
                        <div>نسبة الرسوم الإدارية (مرة واحدة): {String(createResult.service_fee_pct)}%</div>
                      )}
                      {"service_fee_amount" in createResult && createResult.service_fee_amount != null && (
                        <div>مبلغ الرسوم (مرة واحدة): {formatMoneySAR(String(createResult.service_fee_amount))}</div>
                      )}
                      {"total_payable" in createResult && createResult.total_payable != null && (
                        <div>الإجمالي المستحق: {formatMoneySAR(String(createResult.total_payable))}</div>
                      )}
                      {"installment_amount" in createResult && createResult.installment_amount != null && (
                        <div>مبلغ كل قسط (من الخادم): {formatMoneySAR(String(createResult.installment_amount))}</div>
                      )}
                      {"status" in createResult && createResult.status != null && (
                        <div>الحالة: {String(createResult.status)}</div>
                      )}
                    </div>
                  )}
                </Card>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-2">منصة التمويل</label>
                  <select
                    value={formData.platform_id}
                    onChange={(e) => setFormData({ ...formData, platform_id: e.target.value })}
                    disabled={fundingSelectDisabled}
                    className={`w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 ${
                      fundingSelectDisabled ? "bg-slate-50" : ""
                    }`}
                    title={
                      isDevMode
                        ? "متاح بعد تسجيل الدخول"
                        : !canRequestFunding
                          ? "يجب ربط نفاذ وربط منصة متصلة أولاً"
                          : fundingPlatformChoices.length === 0
                            ? "لا توجد منصة متصلة للتمويل"
                            : undefined
                    }
                  >
                    <option value="">اختر المنصة</option>
                    {fundingPlatformChoices.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {platformOptionLabel(p)}
                      </option>
                    ))}
                  </select>
                  {canRequestFunding && approvedPlatforms.length === 0 && !isDevMode ? (
                    <p className="text-xs text-amber-800 mt-2" role="status">
                      تعذر تحميل قائمة المنصات المعتمدة؛ تُعرض المنصات المربوطة فقط.
                    </p>
                  ) : null}
                  {canRequestFunding && fundingPlatformChoices.length === 0 ? (
                    <p className="text-xs text-slate-600 mt-2" role="status">
                      لا توجد منصة متصلة صالحة للتمويل. أكمل الربط من صفحة المنصات أو تحقق من حالة الربط.
                    </p>
                  ) : null}
                  <PlatformSelectionDetail platform={selectedFundingPlatform} />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    المبلغ (ريال سعودي)
                  </label>
                  <Input
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="5000"
                    min={minAmount}
                    step="50"
                    disabled={isDevMode || !canRequestFunding || submitting}
                    className={`font-mono tabular-nums ${isDevMode || !canRequestFunding ? "bg-slate-50" : ""}`}
                    title={isDevMode ? "متاح بعد تسجيل الدخول" : !canRequestFunding ? "يجب ربط نفاذ والمنصة أولاً" : undefined}
                  />
                  {formData.amount && parseFloat(formData.amount) < minAmount && (
                    <p className="text-xs text-red-600 mt-1">أقل مبلغ للتمويل هو {formatInt(minAmount)} SAR</p>
                  )}
                  <p className="text-xs text-slate-500 mt-1">
                    الحد الأدنى: {formatInt(minAmount)} ر.س (من إعدادات المنصة)
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">عدد الأقساط</label>
                  <select
                    value={formData.installments_count}
                    onChange={(e) => {
                      const v = e.target.value;
                      setFormData({ ...formData, installments_count: v });
                      setFieldErrors((fe) => {
                        const next = { ...fe };
                        delete next.installments_count;
                        return next;
                      });
                    }}
                    disabled={isDevMode || !canRequestFunding || submitting}
                    className={`w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 font-mono tabular-nums ${
                      isDevMode || !canRequestFunding ? "bg-slate-50" : ""
                    } ${fieldErrors.installments_count ? "border-red-300 ring-1 ring-red-200" : ""}`}
                    title={isDevMode ? "متاح بعد تسجيل الدخول" : !canRequestFunding ? "يجب ربط نفاذ والمنصة أولاً" : undefined}
                    aria-invalid={Boolean(fieldErrors.installments_count)}
                    aria-describedby={fieldErrors.installments_count ? "funding-installments-error" : undefined}
                  >
                    {fundingInstallmentsCountOptions().map((n) => (
                      <option key={n} value={String(n)}>
                        {formatInt(n)}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.installments_count ? (
                    <p id="funding-installments-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.installments_count}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 mt-1">
                      {(() => {
                        const opts = fundingInstallmentsCountOptions();
                        return `من ${formatInt(opts[0])} إلى ${formatInt(opts[opts.length - 1])} قسطاً — يُقسَّم الإجمالي المستحق (المبلغ + الرسوم لمرة واحدة) بالتساوي.`;
                      })()}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">السبب (اختياري)</label>
                  <textarea
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    placeholder="اذكر سبب طلب التمويل..."
                    disabled={isDevMode || !canRequestFunding || submitting}
                    rows={4}
                    className={`w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 ${
                      isDevMode || !canRequestFunding ? "bg-slate-50" : "bg-white"
                    }`}
                    title={isDevMode ? "متاح بعد تسجيل الدخول" : !canRequestFunding ? "يجب ربط نفاذ والمنصة أولاً" : undefined}
                  />
                </div>

                <Button
                  type="submit"
                  disabled={
                    isDevMode ||
                    !canRequestFunding ||
                    submitting ||
                    !formData.platform_id ||
                    !formData.amount ||
                    fundingPlatformChoices.length === 0
                  }
                  className="w-full"
                  title={
                    isDevMode
                      ? "متاح بعد تسجيل الدخول"
                      : !canRequestFunding
                      ? "يجب ربط نفاذ والمنصة أولاً"
                      : fundingPlatformChoices.length === 0
                        ? "لا توجد منصة متصلة للتمويل"
                        : !formData.platform_id || !formData.amount
                      ? "يرجى إدخال جميع الحقول المطلوبة"
                      : undefined
                  }
                >
                  {submitting ? "جاري الإرسال..." : "إرسال الطلب"}
                </Button>
              </form>
            </Card>
          </div>

          {/* Funding Requests List */}
          <div>
            <Card className="p-6">
              <h2 className="text-xl font-bold mb-4">طلبات التمويل</h2>

              {requests.length === 0 ? (
                <p className="text-slate-600 text-sm text-center py-8">لا توجد طلبات تمويل</p>
              ) : (
                <div className="space-y-3">
                  {requests.map((request) => (
                    <div
                      key={request.id || request.reference_code}
                      onClick={() => handleRequestClick(request)}
                      className="p-4 border border-slate-200 rounded-lg hover:border-[#1677ff] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-900">
                          {request.reference_code || "—"}
                        </span>
                        <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                          request.status === "DISBURSED"
                            ? "bg-green-100 text-green-800 border border-green-200"
                            : request.status === "APPROVED"
                            ? "bg-blue-100 text-blue-800 border border-blue-200"
                            : request.status === "REJECTED"
                            ? "bg-red-100 text-red-800 border border-red-200"
                            : "bg-slate-100 text-slate-800 border border-slate-200"
                        }`}>
                          {mapFundingStatus(request.status)}
                        </span>
                      </div>
                      <div className="grid gap-2 md:grid-cols-2 text-sm">
                        <div>
                          <span className="text-slate-500">مبلغ التمويل (أساسي): </span>
                          <span className="font-medium">
                            {request.amount ? `${request.amount} ريال` : "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500">التاريخ: </span>
                          <span className="font-medium">{formatDate(request.created_at)}</span>
                        </div>
                        {request.installments_count != null && `${request.installments_count}`.trim() !== "" ? (
                          <div>
                            <span className="text-slate-500">عدد الأقساط: </span>
                            <span className="font-medium font-mono tabular-nums">
                              {formatInt(Number(request.installments_count))}
                            </span>
                          </div>
                        ) : null}
                        {request.total_payable != null && `${request.total_payable}`.trim() !== "" ? (
                          <div>
                            <span className="text-slate-500">الإجمالي المستحق: </span>
                            <span className="font-medium font-mono tabular-nums">
                              {formatMoneySAR(String(request.total_payable))}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
        )}
      </Container>

      {/* Detail Drawer/Modal */}
      {showDetailDrawer && selectedRequest && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">تفاصيل طلب التمويل</h3>
              <button
                onClick={() => {
                  setShowDetailDrawer(false);
                  setSelectedRequest(null);
                }}
                className="text-slate-500 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <div>
                  <div className="text-sm text-slate-500 mb-1">رقم المرجع</div>
                  <div className="text-lg font-bold">{selectedRequest.reference_code || "—"}</div>
                </div>
                <span className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-medium ${
                  selectedRequest.status === "DISBURSED"
                    ? "bg-green-100 text-green-800 border border-green-200"
                    : selectedRequest.status === "APPROVED"
                    ? "bg-blue-100 text-blue-800 border border-blue-200"
                    : selectedRequest.status === "REJECTED"
                    ? "bg-red-100 text-red-800 border border-red-200"
                    : "bg-slate-100 text-slate-800 border border-slate-200"
                }`}>
                  {mapFundingStatus(selectedRequest.status)}
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="text-sm text-slate-500 mb-1">المنصة</div>
                  <div className="text-sm font-medium">
                    {selectedRequest.platform_name || "—"}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-slate-500 mb-1">مبلغ التمويل (أساسي)</div>
                  <div className="text-sm font-medium">
                    {selectedRequest.amount ? `${selectedRequest.amount} ريال` : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-slate-500 mb-1">تاريخ الإنشاء</div>
                  <div className="text-sm font-medium">
                    {formatDate(selectedRequest.created_at)}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-slate-500 mb-1">الحالة</div>
                  <div className="text-sm font-medium">
                    {mapFundingStatus(selectedRequest.status)}
                  </div>
                </div>
                {selectedRequest.installments_count != null &&
                `${selectedRequest.installments_count}`.trim() !== "" ? (
                  <div>
                    <div className="text-sm text-slate-500 mb-1">عدد الأقساط</div>
                    <div className="text-sm font-medium font-mono tabular-nums">
                      {formatInt(Number(selectedRequest.installments_count))}
                    </div>
                  </div>
                ) : null}
                {selectedRequest.service_fee_pct != null && `${selectedRequest.service_fee_pct}`.trim() !== "" ? (
                  <div>
                    <div className="text-sm text-slate-500 mb-1">نسبة الرسوم الإدارية (مرة واحدة)</div>
                    <div className="text-sm font-medium font-mono tabular-nums">
                      {String(selectedRequest.service_fee_pct)}%
                    </div>
                  </div>
                ) : null}
                {selectedRequest.service_fee_amount != null &&
                `${selectedRequest.service_fee_amount}`.trim() !== "" ? (
                  <div>
                    <div className="text-sm text-slate-500 mb-1">مبلغ الرسوم (مرة واحدة)</div>
                    <div className="text-sm font-medium font-mono tabular-nums">
                      {formatMoneySAR(String(selectedRequest.service_fee_amount))}
                    </div>
                  </div>
                ) : null}
                {selectedRequest.total_payable != null && `${selectedRequest.total_payable}`.trim() !== "" ? (
                  <div>
                    <div className="text-sm text-slate-500 mb-1">الإجمالي المستحق</div>
                    <div className="text-sm font-medium font-mono tabular-nums">
                      {formatMoneySAR(String(selectedRequest.total_payable))}
                    </div>
                  </div>
                ) : null}
                {selectedRequest.installment_amount != null &&
                `${selectedRequest.installment_amount}`.trim() !== "" ? (
                  <div>
                    <div className="text-sm text-slate-500 mb-1">مبلغ كل قسط (من الخادم)</div>
                    <div className="text-sm font-medium font-mono tabular-nums">
                      {formatMoneySAR(String(selectedRequest.installment_amount))}
                    </div>
                  </div>
                ) : null}
              </div>

              {selectedRequest.reason && (
                <div>
                  <div className="text-sm text-slate-500 mb-1">السبب</div>
                  <div className="text-sm font-medium">{selectedRequest.reason}</div>
                </div>
              )}

              {selectedRequest.status === "DISBURSED" && (
                <div className="pt-4 border-t border-slate-200">
                  <h4 className="text-lg font-bold mb-4">معلومات الإيداع</h4>
                  <div className="grid gap-4 md:grid-cols-2">
                    {selectedRequest.platform_txn_id && (
                      <div>
                        <div className="text-sm text-slate-500 mb-1">رقم المعاملة</div>
                        <div className="text-sm font-medium font-mono">
                          {selectedRequest.platform_txn_id}
                        </div>
                      </div>
                    )}
                    {selectedRequest.disbursed_at && (
                      <div>
                        <div className="text-sm text-slate-500 mb-1">تاريخ الإيداع</div>
                        <div className="text-sm font-medium">
                          {formatDate(selectedRequest.disbursed_at)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
