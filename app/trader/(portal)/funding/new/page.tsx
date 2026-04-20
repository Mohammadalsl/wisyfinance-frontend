"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Input from "@/app/_components/ui/Input";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";
import {
  extractApiFieldErrors,
  fundingInstallmentsCountOptions,
  fundingRequestErrorMessage,
} from "@/app/trader/_lib/fundingApiErrors";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { formatInt } from "@/app/_lib/format";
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

export default function TraderFundingNewPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [tradingLinks, setTradingLinks] = useState<TradingLink[]>([]);
  const [approvedPlatforms, setApprovedPlatforms] = useState<ApprovedPlatform[]>([]);
  const [isDevMode, setIsDevMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    platform_id: "",
    amount: "",
    reason: "",
    installments_count: "1",
  });

  useEffect(() => {
    if (!hasRealToken) {
      let cancelled = false;
      (async () => {
        setIsDevMode(true);
        setLoading(true);
        setProfile({ nafath_verified: false, preferred_platform_id: "" });
        setTradingLinks([]);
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
      const [profileData, linksData, catalog] = await Promise.all([
        authenticatedFetch("/api/v1/trader/me/", t),
        authenticatedFetch("/api/v1/trader/trading-link/", t).catch(() => []),
        fetchApprovedPlatformsCatalog(t),
      ]);
      setProfile(profileData);
      const links = normalizeTraderTradingLinkList(linksData);
      setTradingLinks(links as TradingLink[]);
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
    if (isNaN(amountValue) || amountValue < 1000 || amountValue > 50000) {
      setFieldErrors({});
      setError("المبلغ يجب أن يكون بين 1000 و 50000 ريال");
      return;
    }

    if (!formData.platform_id) {
      setFieldErrors({});
      setError("يرجى اختيار منصة");
      return;
    }

    const installmentsCount = parseInt(formData.installments_count, 10);
    if (
      !Number.isFinite(installmentsCount) ||
      !fundingInstallmentsCountOptions().includes(installmentsCount)
    ) {
      setFieldErrors({ installments_count: "اختر عدد الأقساط بشكل صحيح" });
      setError(null);
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    setSuccess(false);

    try {
      await authenticatedFetch("/api/v1/trader/funding/requests/", token, {
        method: "POST",
        body: JSON.stringify({
          platform_id: Number(formData.platform_id),
          amount: amountValue.toFixed(2),
          reason: formData.reason.trim() || undefined,
          installments_count: installmentsCount,
        }),
      });

      setSuccess(true);
      setTimeout(() => {
        router.push("/trader/funding/requests");
      }, 2000);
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

  if (loading && !isDevMode) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  const nafathVerified = profile?.nafath_verified === true;
  const hasConnectedLink = tradingLinks.some((link) => isTradingLinkStatusConnected(link.status));
  const canRequestFunding = nafathVerified && hasConnectedLink;

  const fundingPlatformChoices = useMemo(
    () => approvedPlatformsForConnectedLinks(tradingLinks, approvedPlatforms),
    [tradingLinks, approvedPlatforms]
  );

  const selectedFundingPlatform = useMemo(() => {
    const id = formData.platform_id.trim();
    if (!id) return null;
    return fundingPlatformChoices.find((p) => String(p.id) === id) ?? null;
  }, [formData.platform_id, fundingPlatformChoices]);

  const fundingSelectDisabled =
    isDevMode ||
    !canRequestFunding ||
    submitting ||
    fundingPlatformChoices.length === 0;

  return (
    <div className="min-h-screen bg-[#F7FAFF]">
      <Container className="py-8">
        <div className="mb-8">
          <Link href="/trader/funding/requests">
            <Button variant="secondary" className="mb-4">
              ← العودة إلى القائمة
            </Button>
          </Link>
          <h1 className="text-3xl font-bold mb-2">طلب تمويل جديد</h1>
          <p className="text-slate-600">إنشاء طلب تمويل جديد</p>
        </div>

        {!nafathVerified && (
          <Card className="p-4 mb-6 bg-amber-50 border-amber-200">
            <p className="text-sm font-semibold text-amber-900">
              ⚠️ يجب ربط نفاذ أولاً. <Link href="/trader/nafath" className="underline">انتقل إلى صفحة نفاذ</Link>
            </p>
          </Card>
        )}

        {nafathVerified && !hasConnectedLink && (
          <Card className="p-4 mb-6 bg-amber-50 border-amber-200">
            <p className="text-sm font-semibold text-amber-900">
              ⚠️ يجب ربط منصة تداول أولاً. <Link href="/trader/platforms" className="underline">انتقل إلى صفحة المنصات</Link>
            </p>
          </Card>
        )}

        <Card className="p-6 max-w-2xl">
          {success ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">✓</div>
              <h2 className="text-2xl font-bold mb-2 text-green-600">تم إرسال الطلب</h2>
              <p className="text-slate-600 mb-4">تم إرسال طلب التمويل بنجاح. سيتم إعادة توجيهك...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <Card className="p-4 bg-red-50 border-red-200">
                  <p className="text-sm text-red-800">{error}</p>
                </Card>
              )}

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
                  min="1000"
                  max="50000"
                  step="500"
                  disabled={isDevMode || !canRequestFunding || submitting}
                  className={isDevMode || !canRequestFunding ? "bg-slate-50" : ""}
                  title={isDevMode ? "متاح بعد تسجيل الدخول" : !canRequestFunding ? "يجب ربط نفاذ والمنصة أولاً" : undefined}
                />
                <p className="text-xs text-slate-500 mt-1">
                  الحد الأدنى: 1,000 ريال | الحد الأقصى: 50,000 ريال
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
                  aria-describedby={fieldErrors.installments_count ? "funding-new-installments-error" : undefined}
                >
                  {fundingInstallmentsCountOptions().map((n) => (
                    <option key={n} value={String(n)}>
                      {formatInt(n)}
                    </option>
                  ))}
                </select>
                {fieldErrors.installments_count ? (
                  <p id="funding-new-installments-error" className="text-xs text-red-600 mt-1">
                    {fieldErrors.installments_count}
                  </p>
                ) : (
                    <p className="text-xs text-slate-500 mt-1">
                      {(() => {
                        const opts = fundingInstallmentsCountOptions();
                        return `من ${formatInt(opts[0])} إلى ${formatInt(opts[opts.length - 1])} قسطاً — الإجمالي المستحق يُقسَّم بالتساوي (المبلغ + رسوم لمرة واحدة).`;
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
                className="w-full md:w-auto"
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
          )}
        </Card>
      </Container>
    </div>
  );
}
