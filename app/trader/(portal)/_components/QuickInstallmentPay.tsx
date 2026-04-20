"use client";

import { useState } from "react";
import Link from "next/link";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Input from "@/app/_components/ui/Input";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { formatMoneySAR, formatInt, formatNumber, formatDateYMD } from "@/app/_lib/format";

type Installment = {
  id?: string;
  amount: number;
  due_date: string;
  status: "paid" | "due" | "upcoming" | "DUE_SOON" | "UPCOMING" | "PAID";
  [key: string]: any;
};

type QuickInstallmentPayProps = {
  nextInstallment: Installment | null;
  devMode: boolean;
  token?: string | null;
  onPaid: (updatedInstallment: Installment) => void;
};

function formatDate(dateString: string) {
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("ar-SA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return dateString;
  }
}

export default function QuickInstallmentPay({
  nextInstallment,
  devMode,
  token,
  onPaid,
}: QuickInstallmentPayProps) {
  const [showModal, setShowModal] = useState(false);
  const [amount, setAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("mada");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!nextInstallment) return null;

  const fullAmount = nextInstallment.amount;
  const dueDate = formatDate(nextInstallment.due_date);
  const isPaid = nextInstallment.status === "paid" || nextInstallment.status === "PAID";
  const isDue = nextInstallment.status === "due" || nextInstallment.status === "DUE_SOON";
  const isUpcoming = nextInstallment.status === "upcoming" || nextInstallment.status === "UPCOMING";

  const handleOpenModal = () => {
    setShowModal(true);
    setAmount(fullAmount.toString());
    setError(null);
    setSuccess(false);
  };

  const handleCloseModal = () => {
    if (!loading) {
      setShowModal(false);
      setAmount("");
      setError(null);
      setSuccess(false);
    }
  };

  const handleAmountChip = (type: "full" | "half" | "custom") => {
    if (type === "full") {
      setAmount(fullAmount.toString());
    } else if (type === "half") {
      setAmount((fullAmount / 2).toFixed(2));
    } else {
      setAmount("");
    }
  };

  async function handleConfirm() {
    if (!nextInstallment) return;

    const payAmount = parseFloat(amount);
    if (!payAmount || payAmount <= 0 || payAmount > fullAmount) {
      setError("يرجى إدخال مبلغ صحيح");
      return;
    }

    setLoading(true);
    setError(null);

    if (devMode) {
      // Simulate success in dev mode
      setTimeout(() => {
        const updated: Installment = {
          id: nextInstallment.id,
          amount: nextInstallment.amount,
          due_date: nextInstallment.due_date,
          status: "PAID",
        };
        onPaid(updated);
        setSuccess(true);
        setLoading(false);
        setTimeout(() => {
          setShowModal(false);
          setSuccess(false);
        }, 1500);
      }, 600);
    } else {
      // Real mode - call API
      try {
        // Placeholder API call - adjust endpoint when ready
        await authenticatedFetch("/api/v1/trader/installments/pay/", token!, {
          method: "POST",
          body: JSON.stringify({
            installment_id: nextInstallment.id,
            amount: payAmount,
            payment_method: paymentMethod,
          }),
        });

        const updated: Installment = {
          id: nextInstallment.id,
          amount: nextInstallment.amount,
          due_date: nextInstallment.due_date,
          status: "PAID",
        };
        onPaid(updated);
        setSuccess(true);
        setTimeout(() => {
          setShowModal(false);
          setSuccess(false);
        }, 1500);
      } catch (err: any) {
        if (err?.status === 404) {
          setError("تعذر إتمام السداد عبر التطبيق في الوقت الحالي.");
        } else {
          setError(formatAuthErrorPayload(err?.data, "حدث خطأ في السداد"));
        }
      } finally {
        setLoading(false);
      }
    }
  }

  return (
    <>
      <Card className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold mb-1 text-slate-800">القسط القادم</h3>
            <p className="text-sm text-slate-600">موعد الاستحقاق: {dueDate}</p>
          </div>
          {isPaid ? (
            <span className="inline-flex items-center rounded-full bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0] px-3 py-1 text-xs font-medium">
              مدفوع
            </span>
          ) : isDue ? (
            <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1 text-xs font-medium">
              مستحق
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-600 border border-slate-200 px-3 py-1 text-xs font-medium">
              قادم
            </span>
          )}
        </div>

        <div className="mb-4">
          <div className="text-3xl font-bold text-slate-900 mb-1 font-mono tabular-nums ltr text-right">
            {formatMoneySAR(fullAmount)}
          </div>
          <div className="text-sm text-slate-500 ltr text-right">
            بدون فائدة على القسط — رسوم الخدمة تُحسب مرة واحدة عند التمويل
          </div>
        </div>

        {!isPaid && (
          <div className="flex gap-3">
            <Button variant="primary" onClick={handleOpenModal} className="flex-1">
              سداد القسط
            </Button>
            <Link href="/trader/payments">
              <Button variant="secondary" className="text-sm">
                عرض جدول الدفعات
              </Button>
            </Link>
          </div>
        )}

        {isPaid && (
          <Link href="/trader/payments">
            <Button variant="secondary" className="w-full">
              عرض جدول الدفعات
            </Button>
          </Link>
        )}
      </Card>

      {/* Payment Modal */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={handleCloseModal}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Card className="p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-800">سداد القسط</h3>
                <button
                  onClick={handleCloseModal}
                  disabled={loading}
                  className="text-slate-500 hover:text-slate-900 disabled:opacity-50"
                >
                  ✕
                </button>
              </div>

              {/* Summary */}
              <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-slate-600">المبلغ المستحق:</span>
                  <span className="text-lg font-bold text-slate-900 font-mono tabular-nums ltr text-right">{formatMoneySAR(fullAmount)}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-slate-600">موعد الاستحقاق:</span>
                  <span className="text-sm font-medium text-slate-700">{dueDate}</span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-sm text-slate-600">ملاحظة:</span>
                  <span className="text-xs text-slate-500 text-right">
                    لا رسوم إضافية على هذا القسط (الرسوم الإدارية تُدفع مرة واحدة مع التمويل)
                  </span>
                </div>
              </div>

              {/* Amount Input */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2 text-slate-700">المبلغ</label>
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  disabled={loading}
                  className="text-lg"
                  min="0"
                  max={fullAmount}
                />
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => handleAmountChip("full")}
                    disabled={loading}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      amount === fullAmount.toString()
                        ? "bg-[#1677ff] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    كامل
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAmountChip("half")}
                    disabled={loading}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      amount === (fullAmount / 2).toFixed(2)
                        ? "bg-[#1677ff] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAmountChip("custom")}
                    disabled={loading}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                  >
                    مبلغ آخر
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-3 text-slate-700">طريقة الدفع</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="mada"
                      checked={paymentMethod === "mada"}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      disabled={loading}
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
                      disabled={loading}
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
                      disabled={loading}
                      className="w-4 h-4 text-[#1677ff]"
                    />
                    <span className="text-sm font-medium text-slate-700">تحويل بنكي</span>
                  </label>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800">تم السداد بنجاح</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  variant="primary"
                  onClick={handleConfirm}
                  disabled={loading || !amount || parseFloat(amount) <= 0}
                  className="flex-1"
                >
                  {loading ? "جاري المعالجة..." : "تأكيد السداد"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleCloseModal}
                  disabled={loading}
                  className="flex-1"
                >
                  إلغاء
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
