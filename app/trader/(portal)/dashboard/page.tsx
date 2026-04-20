"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { mapFundingStatus } from "@/app/trader/_lib/status";
import { formatMoneySAR, formatInt, formatDateYMD, formatNumberEN } from "@/app/_lib/format";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";
import {
  isTradingLinkStatusConnected,
  normalizeTraderTradingLinkList,
} from "@/app/trader/_lib/tradingLinkUi";
import {
  formatTraderWalletNumber,
  isTraderNameVerifiedByNafath,
  traderDisplayFullName,
  traderCreditDisplay,
  type TraderMeProfile,
} from "@/app/trader/_lib/traderProfileUi";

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

const mockTrader: TraderProfile = {
  first_name: "مشعل",
  last_name: "العمري",
  name: "مشعل العمري",
  nafath_verified: false,
  name_verified_by_nafath: false,
  wallet_number: "WF-WLT-10001",
  preferred_platform_id: "",
};

export default function TraderDashboardPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [tradingLinks, setTradingLinks] = useState<TradingLink[]>([]);
  const [fundingRequests, setFundingRequests] = useState<FundingRequest[]>([]);
  const [isDevMode, setIsDevMode] = useState(false);

  useEffect(() => {
    if (!hasRealToken) {
      setIsDevMode(true);
      setProfile(mockTrader);
      setTradingLinks([]);
      setFundingRequests([]);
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
      const [profileData, linksData, requestsData] = await Promise.all([
        authenticatedFetch("/api/v1/trader/me/", t),
        authenticatedFetch("/api/v1/trader/trading-link/", t).catch(() => []),
        authenticatedFetch("/api/v1/trader/funding/requests/", t).catch(() => []),
      ]);
      setProfile(profileData);
      setTradingLinks(normalizeTraderTradingLinkList(linksData) as TradingLink[]);
      setFundingRequests(Array.isArray(requestsData) ? requestsData : []);
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.replace("/trader/login");
      }
    } finally {
      setLoading(false);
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
  const nameNafathVerified = isTraderNameVerifiedByNafath(profile);
  const displayFullName = traderDisplayFullName(profile);
  const hasConnectedLink = tradingLinks.some((link) => isTradingLinkStatusConnected(link.status));
  const credit = traderCreditDisplay(profile);

  return (
    <div className="min-h-screen bg-[#F7FAFF]">
      <Container className="py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">لوحة التحكم</h1>
          <p className="text-slate-600">نظرة عامة على حسابك وتمويلاتك</p>
          {displayFullName !== "—" ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-700">
              <span className="font-medium">{displayFullName}</span>
              {nameNafathVerified ? (
                <span className="inline-flex items-center rounded-full bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0] px-2 py-0.5 text-[11px] font-medium">
                  الاسم موثّق عبر نفاذ
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 text-[11px] font-medium">
                  اسم غير موثّق بعد
                </span>
              )}
            </div>
          ) : null}
          {formatTraderWalletNumber(profile?.wallet_number) !== "—" ? (
            <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums ltr" dir="ltr">
              رقم المحفظة: {formatTraderWalletNumber(profile?.wallet_number)}
            </p>
          ) : null}
        </div>

        {/* Quick Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="p-6">
            <div className="text-sm text-slate-600 mb-2">حالة نفاذ</div>
            {nafathVerified ? (
              <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 border border-green-200 px-3 py-1 text-xs font-medium">
                موثق
              </span>
            ) : (
              <div>
                <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1 text-xs font-medium mb-2">
                  غير موثق
                </span>
                <Link href="/trader/nafath" className="block mt-2">
                  <Button variant="primary" className="text-xs w-full">
                    ربط نفاذ
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <div className="text-sm text-slate-600 mb-2">حالة ربط المنصة</div>
            {hasConnectedLink ? (
              <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 border border-green-200 px-3 py-1 text-xs font-medium">
                مربوط
              </span>
            ) : (
              <div>
                <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1 text-xs font-medium mb-2">
                  غير مربوط
                </span>
                <Link href="/trader/platforms" className="block mt-2">
                  <Button variant="primary" className="text-xs w-full">
                    ربط منصة
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <div className="text-sm text-slate-600 mb-2">الحد المتاح</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums ltr text-right mb-1">
              {credit.available != null ? formatMoneySAR(credit.available) : "—"}
            </div>
            {credit.total != null ? (
              <div className="text-xs text-slate-500 font-mono tabular-nums ltr text-right">
                من أصل {formatMoneySAR(credit.total)}
              </div>
            ) : (
              <div className="text-xs text-slate-500">يُعرض عند توفر البيانات من الخادم</div>
            )}
          </Card>
        </div>

        {/* Latest Funding Requests */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">أحدث طلبات التمويل</h2>
            <Link href="/trader/funding">
              <Button variant="secondary" className="text-sm">
                عرض الكل
              </Button>
            </Link>
          </div>

          {fundingRequests.length === 0 ? (
            <p className="text-slate-600 text-sm text-center py-4">لا توجد طلبات تمويل</p>
          ) : (
            <div className="space-y-3">
              {fundingRequests.slice(0, 5).map((request) => (
                <div
                  key={request.id || request.reference_code}
                  className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:border-[#1677ff] transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-sm font-medium text-slate-900 font-mono tabular-nums ltr text-right">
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
                    <div className="grid gap-2 md:grid-cols-3 text-sm">
                      <div>
                        <span className="text-slate-500">المنصة: </span>
                        <span className="font-medium">{request.platform_name || "—"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">المبلغ: </span>
                        <span className="font-medium font-mono tabular-nums ltr text-right">
                          {request.amount ? formatMoneySAR(request.amount) : "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">التاريخ: </span>
                        <span className="font-medium font-mono tabular-nums ltr text-right">{formatDateYMD(request.created_at || "", "DD/MM/YYYY")}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </Container>
    </div>
  );
}
