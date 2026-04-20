"use client";

import { useEffect, useState, useCallback } from "react";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import { getTraderToken } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { formatMoneySAR } from "@/app/_lib/format";
import Button from "@/app/_components/ui/Button";
import Link from "next/link";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";
import { normalizeInstallmentsToSchedule, type TraderPaymentScheduleRow } from "@/app/trader/_lib/traderPaymentSchedule";

const mockPayments: TraderPaymentScheduleRow[] = [
  { date: "20/09/2025", amount: 1750, status: "paid", remaining: 8250 },
  { date: "20/10/2025", amount: 1750, status: "due", remaining: 6500 },
  { date: "20/11/2025", amount: 1750, status: "upcoming", remaining: 4750 },
  { date: "20/12/2025", amount: 1750, status: "upcoming", remaining: 3000 },
  { date: "20/01/2026", amount: 1750, status: "upcoming", remaining: 1250 },
];

export default function TraderPaymentsPage() {
  const { hasRealToken } = useTraderPortalSession();
  const [loading, setLoading] = useState(true);
  const [isDevMode, setIsDevMode] = useState(false);
  const [payments, setPayments] = useState<TraderPaymentScheduleRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadFromApi = useCallback(async (t: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await authenticatedFetch("/api/v1/trader/installments/", t);
      setPayments(normalizeInstallmentsToSchedule(data));
    } catch {
      setPayments([]);
      setLoadError("تعذر تحميل جدول الدفعات حالياً.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasRealToken) {
      setIsDevMode(true);
      setPayments(mockPayments);
      setLoadError(null);
      setLoading(false);
      return;
    }
    const t = getTraderToken();
    if (!t) {
      setLoading(false);
      return;
    }
    setIsDevMode(false);
    void loadFromApi(t);
  }, [hasRealToken, loadFromApi]);

  const nextInstallment = payments.find((p) => p.status === "due");
  const totalPaid = payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + p.amount, 0);
  const totalOutstanding = payments
    .filter((p) => p.status === "due" || p.status === "upcoming")
    .reduce((sum, p) => sum + p.amount, 0);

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
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">الدفعات</h1>
          <p className="text-slate-600">عرض جميع الدفعات والأقساط</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="p-6">
            <div className="text-sm text-slate-600 mb-2">القسط القادم</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums ltr text-right mb-2">
              {nextInstallment ? formatMoneySAR(nextInstallment.amount) : "—"}
            </div>
            {nextInstallment && (
              <div className="text-xs text-slate-500 font-mono tabular-nums ltr text-right">{nextInstallment.date}</div>
            )}
          </Card>
          <Card className="p-6">
            <div className="text-sm text-slate-600 mb-2">إجمالي المدفوع</div>
            <div className="text-2xl font-bold text-green-600 font-mono tabular-nums ltr text-right">
              {!isDevMode && loadError ? "—" : payments.length ? formatMoneySAR(totalPaid) : "—"}
            </div>
          </Card>
          <Card className="p-6">
            <div className="text-sm text-slate-600 mb-2">المتبقي</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums ltr text-right">
              {!isDevMode && loadError ? "—" : payments.length ? formatMoneySAR(totalOutstanding) : "—"}
            </div>
          </Card>
        </div>

        {/* CTA Button for Due Payment */}
        {nextInstallment && (
          <div className="mb-6">
            <Link href="/trader/installments?pay=next">
              <Button variant="primary" className="w-full md:w-auto">
                سداد الآن
              </Button>
            </Link>
          </div>
        )}

        {/* Payments Table */}
        <Card className="p-6">
          <h2 className="text-xl font-bold mb-4">جدول الدفعات</h2>
          {payments.length === 0 ? (
            <p className="text-slate-600 text-center py-8">
              {isDevMode
                ? "لا توجد بيانات معاينة."
                : loadError
                  ? `${loadError} يمكنك المحاولة لاحقاً.`
                  : "لا توجد دفعات مسجلة حالياً."}
            </p>
          ) : null}
          {payments.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">التاريخ</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">المبلغ</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">الحالة</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">المتبقي</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment, idx) => (
                    <tr key={idx} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                      <td className="py-3 px-4 text-sm font-mono tabular-nums ltr text-right">{payment.date}</td>
                      <td className="py-3 px-4 text-sm font-medium font-mono tabular-nums ltr text-right">
                        {formatMoneySAR(payment.amount)}
                      </td>
                      <td className="py-3 px-4">
                        {payment.status === "paid" && (
                          <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 border border-green-200 px-3 py-1 text-xs font-medium">
                            مدفوع
                          </span>
                        )}
                        {payment.status === "due" && (
                          <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1 text-xs font-medium">
                            مستحق
                          </span>
                        )}
                        {payment.status === "upcoming" && (
                          <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-800 border border-slate-200 px-3 py-1 text-xs font-medium">
                            قادم
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm font-mono tabular-nums ltr text-right">
                        {payment.remaining > 0 ? formatMoneySAR(payment.remaining) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </Card>
      </Container>
    </div>
  );
}
