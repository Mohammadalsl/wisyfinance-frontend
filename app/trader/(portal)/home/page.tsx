"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Input from "@/app/_components/ui/Input";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { mapFundingStatus } from "@/app/trader/_lib/status";
import { formatMoneySAR, formatInt, formatDateYMD, formatNumberEN } from "@/app/_lib/format";
import { CONFIG_PATH, MARKET_STATS_PATH } from "@/app/_lib/paths";
import { fetchPublicJson } from "@/app/_lib/publicApi";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";
import {
  isTradingLinkStatusConnected,
  normalizeTraderTradingLinkList,
} from "@/app/trader/_lib/tradingLinkUi";
import { fundingInstallmentsCountOptions } from "@/app/trader/_lib/fundingApiErrors";
import { computeFundingInstallmentBreakdown } from "@/app/_lib/fundingFinance";
import {
  formatTraderWalletNumber,
  isTraderNameVerifiedByNafath,
  traderDisplayFirstName,
  traderDisplayFullName,
  traderCreditDisplay,
  type TraderMeProfile,
} from "@/app/trader/_lib/traderProfileUi";
import {
  normalizeInstallmentsToSchedule,
  type TraderPaymentScheduleRow,
} from "@/app/trader/_lib/traderPaymentSchedule";
import { marketLabelAr, SUPPORTED_MARKET_OPTIONS } from "@/app/_lib/supportedMarkets";

type TraderProfile = TraderMeProfile & {
  preferred_platform_id?: string;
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
  platform_name?: string;
  amount?: string;
  status?: string;
  created_at?: string;
  [key: string]: any;
};

type MarketMover = {
  symbol: string;
  name: string;
  changePercent: number;
  price: number;
  exchange?: string;
};

const mockTrader: TraderProfile = {
  first_name: "مشعل",
  last_name: "العمري",
  name: "مشعل العمري",
  nafath_verified: false,
  name_verified_by_nafath: false,
  wallet_number: "WF-WLT-10001",
  preferred_platform_id: "",
};

const mockPayments: TraderPaymentScheduleRow[] = [
  { date: "20/09/2025", amount: 1750, status: "paid", remaining: 8250 },
  { date: "20/10/2025", amount: 1750, status: "due", remaining: 6500 },
  { date: "20/11/2025", amount: 1750, status: "upcoming", remaining: 4750 },
  { date: "20/12/2025", amount: 1750, status: "upcoming", remaining: 3000 },
];

function formatDate(dateString?: string) {
  if (!dateString) return "—";
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("ar-SA", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return dateString;
  }
}

export default function TraderHomePage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [tradingLinks, setTradingLinks] = useState<TradingLink[]>([]);
  const [fundingRequests, setFundingRequests] = useState<FundingRequest[]>([]);
  const [isDevMode, setIsDevMode] = useState(false);
  const [marketMovers, setMarketMovers] = useState<{ gainers: MarketMover[]; losers: MarketMover[] }>({
    gainers: [],
    losers: [],
  });
  const [marketLoading, setMarketLoading] = useState(true);
  const [marketError, setMarketError] = useState(false);
  const [marketLastUpdated, setMarketLastUpdated] = useState<Date | null>(null);
  const [isMockData, setIsMockData] = useState(false);
  const [installments, setInstallments] = useState<TraderPaymentScheduleRow[]>([]);
  const [activeTab, setActiveTab] = useState<"funding" | "payments" | "stocks">("funding");
  /** Filter for الأسهم tab: ALL or exchange code (TADAWUL, NYSE, …). */
  const [stockMarketFilter, setStockMarketFilter] = useState<string>("ALL");
  const [openPanel, setOpenPanel] = useState<null | "calculator" | "quickRequest">(null);
  const [calculatorAmount, setCalculatorAmount] = useState<string>("");
  const [calculatorInstallments, setCalculatorInstallments] = useState<number>(1);
  const DEFAULT_CONFIG = {
    trader: { min_amount: 500, service_fee_percent: 2 },
    currency: "SAR",
  };

  const [config, setConfig] = useState<{
    currency?: string;
    trader?: { min_amount?: number; service_fee_percent?: number };
  } | null>(DEFAULT_CONFIG);
  const [marketStats, setMarketStats] = useState<{
    market?: string;
    trades_count_24h?: number;
    volume_sar_24h?: string;
    source_name?: string;
    source_url?: string;
    as_of?: string;
  } | null>(null);

  const [configError, setConfigError] = useState(false);

  useEffect(() => {
    async function loadConfigAndMarket() {
      const cfgRes = await fetchPublicJson<{
        trader?: { min_amount?: string; service_fee_percent?: string };
        partner?: { platform_fee_percent?: string };
        currency?: string;
      }>(CONFIG_PATH, "/api/config");

      if (cfgRes.ok && cfgRes.data) {
        const d = cfgRes.data;
        const minAmt = parseFloat(String(d.trader?.min_amount ?? "500"));
        const svc = parseFloat(String(d.trader?.service_fee_percent ?? "2"));
        setConfig({
          currency: d.currency || "SAR",
          trader: {
            min_amount: Number.isFinite(minAmt) ? minAmt : 500,
            service_fee_percent: Number.isFinite(svc) ? svc : 2,
          },
        });
        setConfigError(false);
      } else {
        setConfigError(true);
        setConfig(DEFAULT_CONFIG);
      }

      const mRes = await fetchPublicJson<{
        market?: string;
        trades_count_24h?: number;
        volume_sar_24h?: string;
        source_name?: string;
        source_url?: string;
      }>(MARKET_STATS_PATH, "/api/market-stats");
      setMarketStats(mRes.ok ? mRes.data : null);
    }
    loadConfigAndMarket();
  }, []);

  useEffect(() => {
    if (!hasRealToken) {
      setIsDevMode(true);
      setProfile(mockTrader);
      setTradingLinks([]);
      setFundingRequests([]);
      setInstallments(mockPayments);
      setLoading(false);
      return;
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
      try {
        const dash = await authenticatedFetch("/api/v1/trader/dashboard/", t);
        const prof = dash?.profile ?? dash?.trader ?? dash;
        setProfile(typeof prof === "object" && prof ? prof : null);
        const linksRaw = dash?.trading_links ?? dash?.trading_link;
        const linksAsArray = Array.isArray(linksRaw) ? linksRaw : linksRaw ? [linksRaw] : [];
        setTradingLinks(normalizeTraderTradingLinkList(linksAsArray) as TradingLink[]);
        const reqRaw =
          dash?.funding_requests ??
          dash?.recent_funding_requests ??
          dash?.funding_summary?.requests ??
          dash?.funding_summary?.recent_requests;
        setFundingRequests(Array.isArray(reqRaw) ? reqRaw : []);
        try {
          const inst = await authenticatedFetch("/api/v1/trader/installments/", t);
          setInstallments(normalizeInstallmentsToSchedule(inst));
        } catch {
          setInstallments([]);
        }
      } catch {
        const [profileData, linksData, requestsData] = await Promise.all([
          authenticatedFetch("/api/v1/trader/me/", t),
          authenticatedFetch("/api/v1/trader/trading-link/", t).catch(() => []),
          authenticatedFetch("/api/v1/trader/funding/requests/", t).catch(() => []),
        ]);
        setProfile(profileData);
        setTradingLinks(normalizeTraderTradingLinkList(linksData) as TradingLink[]);
        setFundingRequests(Array.isArray(requestsData) ? requestsData : []);
        try {
          const inst = await authenticatedFetch("/api/v1/trader/installments/", t);
          setInstallments(normalizeInstallmentsToSchedule(inst));
        } catch {
          setInstallments([]);
        }
      }
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.replace("/trader/login");
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadMarketData() {
    try {
      setMarketLoading(true);
      setMarketError(false);
      
      // Load market movers (still from frontend API route for now)
      const res = await fetch("/api/market-movers");
      if (!res.ok) throw new Error();
      
      const data = await res.json();
      setMarketMovers({
        gainers: data.gainers || [],
        losers: data.losers || [],
      });
      setIsMockData(data.isMock || false);
      setMarketLastUpdated(new Date());
    } catch {
      setMarketError(true);
      setIsMockData(true);
    } finally {
      setMarketLoading(false);
    }
  }

  useEffect(() => {
    loadMarketData();
    const interval = setInterval(() => {
      loadMarketData();
    }, 20000);
    return () => clearInterval(interval);
  }, []);

  const minAmtCfg = config?.trader?.min_amount ?? 500;
  const svcPctCfg = config?.trader?.service_fee_percent ?? 2;
  const homeCalculatorPreview = useMemo(() => {
    const p = parseFloat(calculatorAmount);
    if (!Number.isFinite(p) || p < minAmtCfg) return null;
    return computeFundingInstallmentBreakdown(p, svcPctCfg, calculatorInstallments);
  }, [calculatorAmount, minAmtCfg, svcPctCfg, calculatorInstallments]);

  const filteredStockGainers = useMemo(() => {
    const g = marketMovers.gainers;
    if (stockMarketFilter === "ALL") return g;
    const code = stockMarketFilter.toUpperCase();
    return g.filter((m) => (m.exchange || "TADAWUL").toUpperCase() === code);
  }, [marketMovers.gainers, stockMarketFilter]);

  const filteredStockLosers = useMemo(() => {
    const l = marketMovers.losers;
    if (stockMarketFilter === "ALL") return l;
    const code = stockMarketFilter.toUpperCase();
    return l.filter((m) => (m.exchange || "TADAWUL").toUpperCase() === code);
  }, [marketMovers.losers, stockMarketFilter]);

  if (loading && !isDevMode) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  const firstName = traderDisplayFirstName(profile, "مشعل");
  const fullNameForDisplay = traderDisplayFullName(profile);
  const nameNafathVerified = isTraderNameVerifiedByNafath(profile);
  const nafathVerified = profile?.nafath_verified === true;
  const hasConnectedLink = tradingLinks.some((link) => isTradingLinkStatusConnected(link.status));

  const nextInstallment = installments.find((p) => p.status === "due" || p.status === "upcoming");
  const credit = traderCreditDisplay(profile);

  return (
    <div className="min-h-screen bg-[#F7FAFF]">
      <Container className="py-6">
        {configError && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            ⚠️ تعذر تحميل إعدادات التمويل حالياً
          </div>
        )}
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1">مرحباً {firstName}</h1>
          <p className="text-sm text-slate-600">نظرة عامة على حسابك</p>
          {fullNameForDisplay !== "—" ? (
            <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
              <span className="text-slate-600">{fullNameForDisplay}</span>
              {nameNafathVerified ? (
                <span className="inline-flex items-center rounded-full bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0] px-2 py-0.5 text-[10px] font-medium">
                  موثّق نفاذ
                </span>
              ) : null}
            </p>
          ) : null}
          {formatTraderWalletNumber(profile?.wallet_number) !== "—" ? (
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums ltr" dir="ltr">
              رقم المحفظة: {formatTraderWalletNumber(profile?.wallet_number)}
            </p>
          ) : null}
        </div>

        {/* A) Compact Summary Row - 4 small cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6">
          {/* الرصيد المتاح */}
          <Card className="p-4">
            <div className="text-xs text-slate-600 mb-1">الرصيد المتاح</div>
            <div className="text-lg font-bold text-slate-900 font-mono tabular-nums ltr text-right">
              {credit.available != null ? formatMoneySAR(credit.available) : "—"}
            </div>
          </Card>

          {/* Market Stats - Trades Count */}
          <Card className="p-4">
            <div className="text-xs text-slate-600 mb-1">عدد الصفقات (24 ساعة)</div>
            {marketStats?.market ? (
              <div className="text-[10px] text-slate-500 mb-0.5">{marketLabelAr(marketStats.market)}</div>
            ) : null}
            <div className="text-lg font-bold text-slate-900 font-mono tabular-nums ltr text-right">
              {marketStats?.trades_count_24h !== undefined ? formatInt(marketStats.trades_count_24h) : "لا تتوفر بيانات حالياً"}
            </div>
          </Card>

          {/* Market Stats - Volume */}
          <Card className="p-4">
            <div className="text-xs text-slate-600 mb-1">حجم التداول (24 ساعة)</div>
            <div className="text-lg font-bold text-slate-900 font-mono tabular-nums ltr text-right">
              {marketStats?.volume_sar_24h ? formatMoneySAR(marketStats.volume_sar_24h) : "لا تتوفر بيانات حالياً"}
            </div>
            {marketStats?.source_url && (
              <div className="mt-1">
                <a
                  href={marketStats.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#1677ff] hover:underline"
                >
                  المصدر: {marketStats.source_name || "رابط"}
                </a>
              </div>
            )}
          </Card>

          {/* حالة نفاذ */}
          <Card className="p-4">
            <div className="text-xs text-slate-600 mb-2">حالة نفاذ</div>
            <div className="flex items-center justify-between">
              {nafathVerified ? (
                <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 border border-green-200 px-2 py-0.5 text-xs font-medium">
                  موثق
                </span>
              ) : (
                <>
                  <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 text-xs font-medium">
                    غير موثق
                  </span>
                  <Link href="/trader/nafath">
                    <button className="text-xs text-[#1677ff] hover:underline">ربط</button>
                  </Link>
                </>
              )}
            </div>
          </Card>

          {/* حالة ربط المنصة */}
          <Card className="p-4">
            <div className="text-xs text-slate-600 mb-2">حالة ربط المنصة</div>
            <div className="flex items-center justify-between">
              {hasConnectedLink ? (
                <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 border border-green-200 px-2 py-0.5 text-xs font-medium">
                  مربوط
                </span>
              ) : (
                <>
                  <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 text-xs font-medium">
                    غير مربوط
                  </span>
                  <Link href="/trader/platforms">
                    <button className="text-xs text-[#1677ff] hover:underline">ربط</button>
                  </Link>
                </>
              )}
            </div>
          </Card>

          {/* القسط القادم */}
          <Card className="p-4">
            <div className="text-xs text-slate-600 mb-1">القسط القادم</div>
            {nextInstallment ? (
              <>
                <div className="text-base font-bold text-slate-900 font-mono tabular-nums ltr text-right mb-1">
                  {formatMoneySAR(nextInstallment.amount)}
                </div>
                <div className="text-xs text-slate-500 font-mono tabular-nums ltr text-right mb-1">
                  {nextInstallment.date}
                </div>
                <p className="text-[10px] text-slate-400 leading-snug mb-1">
                  بدون فائدة على القسط — رسوم الخدمة تُحسب مرة واحدة عند التمويل فقط.
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    nextInstallment.status === "due"
                      ? "bg-amber-100 text-amber-800 border border-amber-200"
                      : "bg-slate-100 text-slate-800 border border-slate-200"
                  }`}>
                    {nextInstallment.status === "due" ? "مستحق" : "قادم"}
                  </span>
                  <Link href="/trader/payments" className="text-xs text-[#1677ff] hover:underline">
                    عرض الجدول
                  </Link>
                </div>
              </>
            ) : (
              <div className="text-xs text-slate-500">لا يوجد</div>
            )}
          </Card>
        </div>

        {/* B) Quick Actions Card */}
        <Card className="p-5 mb-6">
          <div className="space-y-4">
            {/* Primary Action: Pay Installment */}
            {nextInstallment && nextInstallment.status === "due" ? (
              <Link href="/trader/payments?pay=next">
                <Button variant="primary" className="w-full py-3 text-base font-semibold">
                  ادفع القسط الآن
                </Button>
              </Link>
            ) : (
              <Button variant="primary" className="w-full py-3 text-base font-semibold" disabled>
                ادفع القسط الآن
              </Button>
            )}

            {/* Secondary Actions Row */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/trader/funding" className="flex-1">
                <Button 
                  variant="secondary" 
                  className="w-full"
                  disabled={!nafathVerified || !hasConnectedLink}
                  title={!nafathVerified ? "يرجى ربط نفاذ أولاً" : !hasConnectedLink ? "يرجى ربط المنصة أولاً" : undefined}
                >
                  طلب تمويل
                </Button>
              </Link>
              <button
                onClick={() => setOpenPanel(openPanel === "calculator" ? null : "calculator")}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 transition-colors"
              >
                <span>حاسبة التمويل</span>
                <svg
                  className={`w-4 h-4 transition-transform duration-200 ${openPanel === "calculator" ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>

            {/* Collapsible Calculator Panel */}
            <div
              className={`transition-all duration-200 ease-out overflow-hidden ${
                openPanel === "calculator"
                  ? "max-h-[600px] opacity-100 mt-3"
                  : "max-h-0 opacity-0"
              }`}
            >
              <Card className="p-5 border-t-2 border-[#1677ff]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold">حاسبة التمويل</h3>
                  <button
                    onClick={() => setOpenPanel(null)}
                    className="text-xs text-slate-500 hover:text-slate-700"
                  >
                    إغلاق
                  </button>
                </div>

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
                      min={config?.trader?.min_amount?.toString() || "500"}
                      step="50"
                      className="font-mono tabular-nums"
                    />
                    {calculatorAmount && parseFloat(calculatorAmount) < (config?.trader?.min_amount || 500) && (
                      <p className="text-xs text-red-600 mt-1">أقل مبلغ للتمويل هو {formatInt(config?.trader?.min_amount || 500)} SAR</p>
                    )}
                    <p className="text-xs text-slate-500 mt-1 mb-2">
                      الحد الأدنى: {formatInt(config?.trader?.min_amount || 500)} ر.س
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {(() => {
                        const minAmount = config?.trader?.min_amount || 500;
                        const amounts = [minAmount, minAmount * 2, minAmount * 5, minAmount * 10, minAmount * 20].filter(a => a <= 100000);
                        return amounts;
                      })().map((amount) => (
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
                      onChange={(e) =>
                        setCalculatorInstallments(parseInt(e.target.value, 10) || 1)
                      }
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

                {homeCalculatorPreview ? (
                  <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600">مبلغ التمويل (أصل)</span>
                        <span className="text-sm font-bold text-slate-900 font-mono tabular-nums ltr text-right">
                          {formatMoneySAR(String(homeCalculatorPreview.principalAmount))}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-sm text-slate-600">
                          رسوم إدارية لمرة واحدة ({String(homeCalculatorPreview.serviceFeePct)}% من الأصل)
                        </span>
                        <span className="text-sm font-medium text-slate-700 font-mono tabular-nums ltr text-right shrink-0">
                          {formatMoneySAR(String(homeCalculatorPreview.oneTimeFeeAmount))}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        لا تُفرض شهرياً ولا تُعد فائدة — تُضاف مرة واحدة إلى المبلغ الأصلي.
                      </p>
                      <div className="border-t border-slate-300 pt-3 mt-3">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-semibold text-slate-800">الإجمالي المستحق</span>
                          <span className="text-lg font-bold text-slate-900 font-mono tabular-nums ltr text-right">
                            {formatMoneySAR(String(homeCalculatorPreview.totalPayable))}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-semibold text-[#1677ff]">
                            مبلغ كل قسط ({formatInt(homeCalculatorPreview.installmentsCount)} دفعة)
                          </span>
                          <span className="text-xl font-bold text-[#1677ff] font-mono tabular-nums ltr text-right">
                            {formatMoneySAR(String(homeCalculatorPreview.installmentAmount))}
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

                {homeCalculatorPreview ? (
                  <div className="mt-6">
                    <Link href="/trader/funding">
                      <Button variant="primary" className="w-full" disabled={configError}>
                        طلب التمويل
                      </Button>
                    </Link>
                  </div>
                ) : null}
              </Card>
            </div>

            {/* Warnings */}
            {!nafathVerified && (
              <div className="flex items-center gap-2 p-2 bg-amber-50 border border-amber-200 rounded-lg">
                <span className="text-xs text-amber-800">⚠️ يرجى ربط نفاذ لتفعيل طلب التمويل</span>
              </div>
            )}
            {!hasConnectedLink && (
              <div className="flex items-center justify-between p-2 bg-blue-50 border border-blue-200 rounded-lg">
                <span className="text-xs text-blue-800">اربط المنصة أولاً</span>
                <Link href="/trader/platforms">
                  <Button variant="primary" className="text-xs py-1 px-3">
                    ربط الآن
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </Card>

        {/* C) Follow-up Card with Tabs */}
        <Card className="p-5">
          {/* Tabs */}
          <div className="flex gap-2 mb-4 border-b border-slate-200">
            <button
              onClick={() => setActiveTab("funding")}
              className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                activeTab === "funding"
                  ? "text-[#1677ff] border-b-2 border-[#1677ff]"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              طلبات التمويل
            </button>
            <button
              onClick={() => setActiveTab("payments")}
              className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                activeTab === "payments"
                  ? "text-[#1677ff] border-b-2 border-[#1677ff]"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              الدفعات
            </button>
            <button
              onClick={() => setActiveTab("stocks")}
              className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                activeTab === "stocks"
                  ? "text-[#1677ff] border-b-2 border-[#1677ff]"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              الأسهم
            </button>
          </div>

          {/* Tab Content */}
          <div className="min-h-[200px]">
            {/* طلبات التمويل Tab */}
            {activeTab === "funding" && (
              <div>
                {fundingRequests.length === 0 ? (
                  <p className="text-slate-600 text-sm text-center py-8">لا توجد طلبات تمويل</p>
                ) : (
                  <div className="space-y-2">
                    {fundingRequests.slice(0, 3).map((request) => (
                      <div
                        key={request.id || request.reference_code}
                        className="flex items-center justify-between p-3 border border-slate-200 rounded-lg hover:border-[#1677ff] transition-colors"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-slate-900 font-mono tabular-nums ltr text-right">
                              {request.reference_code || "—"}
                            </span>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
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
                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span>{request.amount ? formatMoneySAR(request.amount) : "—"}</span>
                            <span className="text-slate-300">•</span>
                            <span>{request.platform_name || "—"}</span>
                            {request.installments_count != null && `${request.installments_count}`.trim() !== "" ? (
                              <>
                                <span className="text-slate-300">•</span>
                                <span className="font-mono tabular-nums">
                                  {formatInt(Number(request.installments_count))} قسط
                                </span>
                              </>
                            ) : null}
                            {request.total_payable != null && `${request.total_payable}`.trim() !== "" ? (
                              <>
                                <span className="text-slate-300">•</span>
                                <span>إجمالي {formatMoneySAR(String(request.total_payable))}</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className="pt-2">
                      <Link href="/trader/funding">
                        <Button variant="secondary" className="w-full text-sm">
                          عرض الكل
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* الدفعات Tab */}
            {activeTab === "payments" && (
              <div>
                {installments.length === 0 ? (
                  <p className="text-slate-600 text-sm text-center py-8">لا توجد دفعات</p>
                ) : (
                  <div className="space-y-2">
                    {installments.slice(0, 3).map((payment, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 border border-slate-200 rounded-lg"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-slate-900 font-mono tabular-nums ltr text-right">
                              {formatMoneySAR(payment.amount)}
                            </span>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                              payment.status === "paid"
                                ? "bg-green-100 text-green-800 border border-green-200"
                                : payment.status === "due"
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-slate-100 text-slate-800 border border-slate-200"
                            }`}>
                              {payment.status === "paid" ? "مدفوع" : payment.status === "due" ? "مستحق" : "قادم"}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums ltr text-right">
                            {payment.date}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className="pt-2">
                      <Link href="/trader/payments">
                        <Button variant="secondary" className="w-full text-sm">
                          عرض جدول الدفعات
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* الأسهم Tab */}
            {activeTab === "stocks" && (
              <div>
                <div className="mb-4">
                  <label htmlFor="trader-home-stock-market" className="block text-xs font-medium text-slate-600 mb-1.5">
                    السوق
                  </label>
                  <select
                    id="trader-home-stock-market"
                    value={stockMarketFilter}
                    onChange={(e) => setStockMarketFilter(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                  >
                    <option value="ALL">جميع الأسواق</option>
                    {SUPPORTED_MARKET_OPTIONS.map(({ code, labelAr }) => (
                      <option key={code} value={code}>
                        {labelAr}
                      </option>
                    ))}
                  </select>
                </div>
                {marketError ? (
                  <p className="text-slate-600 text-sm text-center py-8">تعذر جلب البيانات</p>
                ) : marketLoading && marketMovers.gainers.length === 0 ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-12 bg-slate-100 rounded animate-pulse"></div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Top 3 Gainers */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                        <h4 className="text-sm font-semibold text-slate-700">الأكثر ارتفاعاً</h4>
                      </div>
                      <div className="space-y-1.5">
                        {filteredStockGainers.length === 0 ? (
                          <p className="text-xs text-slate-500 py-2">لا توجد أسهم لهذا السوق في العرض الحالي.</p>
                        ) : null}
                        {filteredStockGainers.slice(0, 3).map((stock, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded text-sm">
                            <div>
                              <span className="font-medium font-mono tabular-nums ltr">{stock.symbol}</span>
                              <span className="text-xs text-slate-500 mr-2">{stock.name}</span>
                              {stock.exchange ? (
                                <span className="text-[10px] text-slate-400 mr-1">({marketLabelAr(stock.exchange)})</span>
                              ) : null}
                            </div>
                            <span className="text-green-600 font-medium font-mono tabular-nums ltr text-right">
                              +{formatNumberEN(stock.changePercent)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Top 3 Losers */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-2 h-2 rounded-full bg-red-500"></div>
                        <h4 className="text-sm font-semibold text-slate-700">الأكثر انخفاضاً</h4>
                      </div>
                      <div className="space-y-1.5">
                        {filteredStockLosers.length === 0 ? (
                          <p className="text-xs text-slate-500 py-2">لا توجد أسهم لهذا السوق في العرض الحالي.</p>
                        ) : null}
                        {filteredStockLosers.slice(0, 3).map((stock, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded text-sm">
                            <div>
                              <span className="font-medium font-mono tabular-nums ltr">{stock.symbol}</span>
                              <span className="text-xs text-slate-500 mr-2">{stock.name}</span>
                              {stock.exchange ? (
                                <span className="text-[10px] text-slate-400 mr-1">({marketLabelAr(stock.exchange)})</span>
                              ) : null}
                            </div>
                            <span className="text-red-600 font-medium font-mono tabular-nums ltr text-right">
                              {formatNumberEN(stock.changePercent)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2">
                      <Link href="/trader/funding">
                        <Button variant="secondary" className="w-full text-sm">
                          عرض المزيد
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
      </Container>
    </div>
  );
}
