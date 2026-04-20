"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import { getTraderToken } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { formatMoneySAR, formatInt, formatDateYMD } from "@/app/_lib/format";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";

type Installment = {
  id: string;
  reference_code: string;
  due_date: string;
  amount: number;
  status: "due" | "paid" | "upcoming";
  [key: string]: any;
};

function mapApiInstallmentStatus(s?: string): Installment["status"] {
  const u = String(s || "").toUpperCase();
  if (u === "PAID" || u === "SETTLED" || u === "COMPLETED") return "paid";
  if (u === "DUE" || u === "OVERDUE" || u === "PENDING_PAYMENT") return "due";
  return "upcoming";
}

function normalizeInstallmentRow(row: any): Installment | null {
  const id = row?.id != null ? String(row.id) : "";
  if (!id) return null;
  const amt =
    typeof row.amount === "string" ? parseFloat(row.amount) : Number(row.amount);
  return {
    id,
    reference_code: String(row.reference_code ?? row.ref ?? ""),
    due_date: String(row.due_date ?? row.due_at ?? ""),
    amount: Number.isFinite(amt) ? amt : 0,
    status: mapApiInstallmentStatus(row.status),
    ...row,
  };
}

const mockInstallments: Installment[] = [
  {
    id: "i1",
    reference_code: "REF-001",
    due_date: "2025-10-20",
    amount: 1750,
    status: "due",
  },
  {
    id: "i2",
    reference_code: "REF-001",
    due_date: "2025-11-20",
    amount: 1750,
    status: "upcoming",
  },
  {
    id: "i3",
    reference_code: "REF-001",
    due_date: "2025-12-20",
    amount: 1750,
    status: "upcoming",
  },
  {
    id: "i4",
    reference_code: "REF-002",
    due_date: "2025-09-15",
    amount: 2000,
    status: "paid",
  },
  {
    id: "i5",
    reference_code: "REF-002",
    due_date: "2025-10-15",
    amount: 2000,
    status: "paid",
  },
  {
    id: "i6",
    reference_code: "REF-002",
    due_date: "2025-11-15",
    amount: 2000,
    status: "upcoming",
  },
];

export default function TraderInstallmentsPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [isDevMode, setIsDevMode] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedInstallment, setSelectedInstallment] = useState<Installment | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>("mada");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!hasRealToken) {
      setIsDevMode(true);
      const stored =
        typeof window !== "undefined" ? localStorage.getItem("trader_installments") : null;
      if (stored) {
        try {
          setInstallments(JSON.parse(stored));
        } catch {
          setInstallments(mockInstallments);
        }
      } else {
        setInstallments(mockInstallments);
      }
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
    loadInstallments(t);
  }, [router, hasRealToken]);

  // Check for ?pay=next query param
  useEffect(() => {
    if (searchParams?.get("pay") === "next" && installments.length > 0) {
      const nextDue = installments.find((i) => i.status === "due");
      if (nextDue) {
        setSelectedInstallment(nextDue);
        setShowPaymentModal(true);
      }
    }
  }, [searchParams, installments]);

  // Persist to localStorage in dev mode
  useEffect(() => {
    if (isDevMode && typeof window !== "undefined") {
      localStorage.setItem("trader_installments", JSON.stringify(installments));
    }
  }, [installments, isDevMode]);

  async function loadInstallments(t: string) {
    try {
      setLoading(true);
      const data = await authenticatedFetch("/api/v1/trader/installments/", t);
      const rows = Array.isArray(data) ? data : [];
      const norm = rows.map(normalizeInstallmentRow).filter(Boolean) as Installment[];
      setInstallments(norm);
    } catch {
      setInstallments([]);
    } finally {
      setLoading(false);
    }
  }

  function handlePayNow(installment: Installment) {
    setSelectedInstallment(installment);
    setShowPaymentModal(true);
  }

  async function handleConfirmPayment() {
    if (!selectedInstallment) return;

    setProcessing(true);

    if (isDevMode) {
      // Simulate payment in dev mode
      setTimeout(() => {
        setInstallments((prev) =>
          prev.map((inst) =>
            inst.id === selectedInstallment.id ? { ...inst, status: "paid" as const } : inst
          )
        );
        setProcessing(false);
        setShowPaymentModal(false);
        setSelectedInstallment(null);
      }, 800);
    } else {
      // Real payment API call
      try {
        await authenticatedFetch(`/api/v1/trader/installments/${selectedInstallment.id}/pay/`, token!, {
          method: "POST",
          body: JSON.stringify({}),
        });
        await loadInstallments(token!);
        setShowPaymentModal(false);
        setSelectedInstallment(null);
      } catch (err: any) {
        // Handle error
      } finally {
        setProcessing(false);
      }
    }
  }

  const dueNow = installments.filter((i) => i.status === "due");
  const dueThisMonth = installments.filter((i) => {
    if (i.status !== "due" && i.status !== "upcoming") return false;
    const dueDate = new Date(i.due_date);
    const now = new Date();
    return dueDate.getMonth() === now.getMonth() && dueDate.getFullYear() === now.getFullYear();
  });
  const totalRemaining = installments
    .filter((i) => i.status === "due" || i.status === "upcoming")
    .reduce((sum, i) => sum + i.amount, 0);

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
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 text-slate-800">الدفعات</h1>
          <p className="text-slate-600">إدارة ودفع الأقساط المستحقة</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="p-6">
            <div className="text-sm text-slate-600 mb-2">المستحق الآن</div>
            <div className="text-2xl font-bold text-amber-600 font-mono tabular-nums ltr text-right">
              {formatMoneySAR(dueNow.reduce((sum, i) => sum + i.amount, 0))}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {formatInt(dueNow.length)} دفعة
            </div>
          </Card>

          <Card className="p-6">
            <div className="text-sm text-slate-600 mb-2">المستحق هذا الشهر</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums ltr text-right">
              {formatMoneySAR(dueThisMonth.reduce((sum, i) => sum + i.amount, 0))}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {formatInt(dueThisMonth.length)} دفعة
            </div>
          </Card>

          <Card className="p-6">
            <div className="text-sm text-slate-600 mb-2">إجمالي المتبقي</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums ltr text-right">
              {formatMoneySAR(totalRemaining)}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {formatInt(installments.filter((i) => i.status === "due" || i.status === "upcoming").length)} دفعة
            </div>
          </Card>
        </div>

        {/* Installments Table */}
        <Card className="p-6">
          <h2 className="text-xl font-bold mb-4">قائمة الدفعات</h2>
          {installments.length === 0 ? (
            <p className="text-slate-600 text-center py-8">لا توجد دفعات</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">رقم الطلب</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">تاريخ الاستحقاق</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">المبلغ</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">الحالة</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">الإجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {installments.map((installment) => (
                    <tr key={installment.id} className="border-b border-slate-100 last:border-0">
                      <td className="py-3 px-4 text-sm font-mono tabular-nums ltr text-right">
                        {installment.reference_code}
                      </td>
                      <td className="py-3 px-4 text-sm font-mono tabular-nums ltr text-right">
                        {formatDateYMD(installment.due_date, "DD/MM/YYYY")}
                      </td>
                      <td className="py-3 px-4 text-sm font-medium font-mono tabular-nums ltr text-right">
                        {formatMoneySAR(installment.amount)}
                      </td>
                      <td className="py-3 px-4">
                        {installment.status === "paid" && (
                          <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 border border-green-200 px-3 py-1 text-xs font-medium">
                            مدفوع
                          </span>
                        )}
                        {installment.status === "due" && (
                          <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1 text-xs font-medium">
                            مستحق
                          </span>
                        )}
                        {installment.status === "upcoming" && (
                          <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-600 border border-slate-200 px-3 py-1 text-xs font-medium">
                            قادم
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {installment.status === "due" ? (
                          <Button
                            variant="primary"
                            onClick={() => handlePayNow(installment)}
                            className="text-sm"
                          >
                            ادفع الآن
                          </Button>
                        ) : installment.status === "paid" ? (
                          <span className="text-xs text-slate-500">—</span>
                        ) : (
                          <span className="text-xs text-slate-500">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </Container>

      {/* Payment Modal */}
      {showPaymentModal && selectedInstallment && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => {
            if (!processing) {
              setShowPaymentModal(false);
              setSelectedInstallment(null);
            }
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Card className="p-6 max-w-md w-full">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-800">تأكيد الدفع</h3>
                <button
                  onClick={() => {
                    if (!processing) {
                      setShowPaymentModal(false);
                      setSelectedInstallment(null);
                    }
                  }}
                  disabled={processing}
                  className="text-slate-500 hover:text-slate-900 disabled:opacity-50"
                >
                  ✕
                </button>
              </div>

              <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-slate-600">المبلغ المستحق</span>
                  <span className="text-lg font-bold text-slate-900 font-mono tabular-nums ltr text-right">
                    {formatMoneySAR(selectedInstallment.amount)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">رقم الطلب</span>
                  <span className="text-sm font-medium text-slate-700 font-mono tabular-nums ltr text-right">
                    {selectedInstallment.reference_code}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">تاريخ الاستحقاق</span>
                  <span className="text-sm font-medium text-slate-700 font-mono tabular-nums ltr text-right">
                    {formatDateYMD(selectedInstallment.due_date, "DD/MM/YYYY")}
                  </span>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium mb-3 text-slate-700">اختر وسيلة الدفع</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="mada"
                      checked={paymentMethod === "mada"}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      disabled={processing}
                      className="w-4 h-4 text-[#1677ff]"
                    />
                    <span className="text-sm font-medium text-slate-700">مدى</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="applepay"
                      checked={paymentMethod === "applepay"}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      disabled={processing}
                      className="w-4 h-4 text-[#1677ff]"
                    />
                    <span className="text-sm font-medium text-slate-700">Apple Pay</span>
                  </label>
                  <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="bank"
                      checked={paymentMethod === "bank"}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      disabled={processing}
                      className="w-4 h-4 text-[#1677ff]"
                    />
                    <span className="text-sm font-medium text-slate-700">تحويل بنكي</span>
                  </label>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="primary"
                  onClick={handleConfirmPayment}
                  disabled={processing}
                  className="flex-1"
                >
                  {processing ? "جاري المعالجة..." : "تأكيد الدفع"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    if (!processing) {
                      setShowPaymentModal(false);
                      setSelectedInstallment(null);
                    }
                  }}
                  disabled={processing}
                  className="flex-1"
                >
                  إلغاء
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
