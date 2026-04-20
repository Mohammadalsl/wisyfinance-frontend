"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import TopNav from "./_components/TopNav";
import WisyHeroBanner from "./_components/home/WisyHeroBanner";
import TraderFinancingSection from "./_components/home/TraderFinancingSection";
import WisyFeaturesSection from "./_components/home/WisyFeaturesSection";
import SiteFooter from "./_components/SiteFooter";
import Container from "./_components/Container";
import Card from "./_components/ui/Card";
import Badge from "./_components/ui/Badge";
import Input from "./_components/ui/Input";
import { buttonClasses } from "./_components/ui/Button";
import { copy } from "./_lib/copy.ar";
import { CONFIG_PATH, MARKET_STATS_PATH } from "./_lib/paths";
import { fetchPublicJson } from "./_lib/publicApi";
import { formatMoneySAR, formatInt } from "./_lib/format";
import {
  computeFundingInstallmentBreakdown,
  fundingInstallmentsCountOptions,
} from "./_lib/fundingFinance";
import { marketLabelAr, SUPPORTED_MARKET_OPTIONS } from "./_lib/supportedMarkets";

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="text-center">
      <div className="text-lg font-semibold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

// Calculator Component
function Calculator() {
  const [amount, setAmount] = useState(10000);
  const [installments, setInstallments] = useState(12);
  const [minAmount, setMinAmount] = useState(500);
  const [feePct, setFeePct] = useState(2);

  useEffect(() => {
    (async () => {
      const { data } = await fetchPublicJson<{
        trader?: { min_amount?: string; service_fee_percent?: string };
      }>(CONFIG_PATH, "/api/config");
      const min = parseFloat(data?.trader?.min_amount || "500");
      const fee = parseFloat(data?.trader?.service_fee_percent || "2");
      if (!Number.isNaN(min) && min > 0) setMinAmount(min);
      if (!Number.isNaN(fee) && fee >= 0) setFeePct(fee);
    })();
  }, []);

  const preview = useMemo(() => {
    if (!Number.isFinite(amount) || amount < minAmount) return null;
    return computeFundingInstallmentBreakdown(amount, feePct, installments);
  }, [amount, minAmount, feePct, installments]);

  const formatNumber = (num: string) => {
    return parseFloat(num).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="font-semibold">{copy.home.calculator.title}</div>
        <Badge>{copy.home.badges.noInterest}</Badge>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs text-slate-500 mb-1">
            {copy.home.calculator.amount}
          </label>
          <Input
            type="number"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            min={minAmount}
            max={50000}
            step={50}
            className="text-sm"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">
            {copy.home.calculator.installments}
          </label>
          <select
            value={installments}
            onChange={(e) => setInstallments(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 font-mono tabular-nums"
          >
            {fundingInstallmentsCountOptions().map((n) => (
              <option key={n} value={n}>
                {formatInt(n)}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 text-right">
          {preview ? (
            <>
              <div className="flex justify-between gap-2 text-xs text-slate-600">
                <span className="font-mono tabular-nums ltr">
                  {formatNumber(preview.oneTimeFeeAmount.toFixed(2))} SAR
                </span>
                <span>
                  {copy.home.calculator.oneTimeAdminFee} ({feePct}% {copy.home.calculator.oneTimeFeeDetail})
                </span>
              </div>
              <div className="flex justify-between gap-2 text-xs text-slate-600">
                <span className="font-mono tabular-nums ltr">
                  {formatNumber(preview.totalPayable.toFixed(2))} SAR
                </span>
                <span>{copy.home.calculator.totalPayable}</span>
              </div>
              <div className="flex justify-between gap-2 text-xs text-slate-700 font-medium">
                <span className="font-mono tabular-nums ltr text-base font-bold text-slate-900">
                  {formatNumber(preview.installmentAmount.toFixed(2))} SAR
                </span>
                <span>{copy.home.calculator.installmentPerPeriod}</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-200 pt-2">
                {copy.home.calculator.installmentExplainer} {copy.home.calculator.serviceFeePaidUpfrontNote}
              </p>
            </>
          ) : (
            <p className="text-xs text-slate-500">
              أدخل مبلغاً لا يقل عن {formatInt(minAmount)} ر.س لعرض التقدير.
            </p>
          )}
        </div>

        <Link href="/trader/login" className={buttonClasses("primary", "w-full")}>
          {copy.home.calculator.submit}
        </Link>
      </div>
    </Card>
  );
}

// Market Stats Component
function MarketStats() {
  const [stats, setStats] = useState<{
    market?: string;
    trades_count_24h?: number;
    volume_sar_24h?: string;
    source_name?: string;
    source_url?: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await fetchPublicJson<{
        market?: string;
        trades_count_24h?: number;
        volume_sar_24h?: string;
        source_name?: string;
        source_url?: string;
      }>(MARKET_STATS_PATH, "/api/market-stats");
      setStats(data);
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <section id="market-stats" className="py-12 scroll-mt-24">
        <Container>
          <h2 className="text-2xl font-bold mb-6">{copy.home.marketStats.title}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-5">
                <div className="h-20 bg-slate-100 animate-pulse rounded" />
              </Card>
            ))}
          </div>
        </Container>
      </section>
    );
  }

  if (!stats) return null;

  return (
    <section id="market-stats" className="py-12 scroll-mt-24">
      <Container>
        <h2 className="text-2xl font-bold mb-6">{copy.home.marketStats.title}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-5">
            <div className="text-sm text-slate-500 mb-2">{copy.home.marketStats.market}</div>
            <div className="text-2xl font-bold text-slate-900">
              {stats.market ? marketLabelAr(stats.market) : "—"}
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-sm text-slate-500 mb-2">{copy.home.marketStats.trades24h}</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums ltr text-right">
              {stats.trades_count_24h !== undefined ? formatInt(stats.trades_count_24h) : "—"}
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-sm text-slate-500 mb-2">{copy.home.marketStats.volumeSar24h}</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums ltr text-right">
              {stats.volume_sar_24h != null ? formatMoneySAR(stats.volume_sar_24h) : "—"}
            </div>
          </Card>
        </div>
        <Card className="p-5 mt-4">
          <div className="text-sm text-slate-500 mb-3">الأسواق المدعومة</div>
          <div className="flex flex-wrap gap-2">
            {SUPPORTED_MARKET_OPTIONS.map(({ code, labelAr }) => (
              <span
                key={code}
                className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
              >
                {labelAr}
              </span>
            ))}
          </div>
        </Card>
        <div className="mt-4 text-center text-xs text-slate-500">
          {copy.home.marketStats.dataSource}{" "}
          {stats.source_name || "—"}
          {stats.source_url ? (
            <>
              {" "}
              <a
                href={stats.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1677ff] hover:underline"
              >
                {copy.home.marketStats.sourceLink}
              </a>
            </>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />

      <WisyHeroBanner />

      {/* Hero */}
      <section id="trader-financing" className="relative overflow-hidden scroll-mt-24">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1677ff]/10 via-white to-transparent" />
        <Container className="relative py-12 md:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            {/* Right content */}
            <div className="space-y-5">
              <div className="flex items-center gap-2">
                <Badge>{copy.home.badges.noInterest}</Badge>
                <Badge>{copy.home.badges.flexiblePayment}</Badge>
                <Badge>{copy.home.badges.platformLink}</Badge>
              </div>

              <h1 className="text-3xl md:text-4xl font-bold leading-tight">
                {copy.home.hero.title}
              </h1>

              <p className="text-slate-600 leading-7">
                {copy.home.hero.description}
              </p>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/trader/register"
                  className={buttonClasses("primary")}
                >
                  {copy.home.hero.buttons.startAsTrader}
                </Link>

                <Link
                  href="/partner/register"
                  className={buttonClasses("secondary")}
                >
                  {copy.home.hero.buttons.registerPartner}
                </Link>

                <a href="#features" className={buttonClasses("ghost")}>
                  {copy.home.hero.buttons.exploreFeatures}
                </a>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4">
                <Stat value="0%" label={copy.home.hero.stats.noInterest} />
                <Stat value="1,250,000+" label={copy.home.hero.stats.tradesCount} />
                <Stat value="120B SAR" label={copy.home.hero.stats.marketSize} />
              </div>
            </div>

            {/* Left calculator card */}
            <Calculator />
          </div>
        </Container>
      </section>

      <TraderFinancingSection />
      <WisyFeaturesSection />

      {/* Market Stats */}
      <MarketStats />

      {/* FAQ */}
      <section id="faq" className="py-12 scroll-mt-24">
        <Container>
          <h2 className="text-2xl font-bold">{copy.home.faq.title}</h2>
          <div className="mt-6 grid gap-3">
            <Card className="p-4">
              <details>
                <summary className="cursor-pointer font-semibold">
                  {copy.home.faq.questions.hasInterest.question}
                </summary>
                <p className="mt-2 text-sm text-slate-600">
                  {copy.home.faq.questions.hasInterest.answer}
                </p>
              </details>
            </Card>
            <Card className="p-4">
              <details>
                <summary className="cursor-pointer font-semibold">
                  {copy.home.faq.questions.serviceFee.question}
                </summary>
                <p className="mt-2 text-sm text-slate-600">
                  {copy.home.faq.questions.serviceFee.answer}
                </p>
              </details>
            </Card>
            <Card className="p-4">
              <details>
                <summary className="cursor-pointer font-semibold">
                  {copy.home.faq.questions.approvalTime.question}
                </summary>
                <p className="mt-2 text-sm text-slate-600">
                  {copy.home.faq.questions.approvalTime.answer}
                </p>
              </details>
            </Card>
            <Card className="p-4">
              <details>
                <summary className="cursor-pointer font-semibold">
                  {copy.home.faq.questions.paymentMethod.question}
                </summary>
                <p className="mt-2 text-sm text-slate-600">
                  {copy.home.faq.questions.paymentMethod.answer}
                </p>
              </details>
            </Card>
          </div>
        </Container>
      </section>
      <SiteFooter />
    </main>
  );
}
