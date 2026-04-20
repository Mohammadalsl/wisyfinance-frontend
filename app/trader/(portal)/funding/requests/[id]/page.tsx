"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Badge from "@/app/_components/ui/Badge";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { mapFundingStatus } from "@/app/trader/_lib/status";
import { formatMoneySAR, formatInt } from "@/app/_lib/format";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";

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

export default function TraderFundingRequestDetailPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState<FundingRequest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDevMode, setIsDevMode] = useState(false);

  useEffect(() => {
    if (!hasRealToken) {
      setIsDevMode(true);
      setRequest(null);
      setError("سجّل الدخول لعرض تفاصيل الطلب");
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
  }, [router, id, hasRealToken]);

  async function loadData(t: string) {
    try {
      setLoading(true);
      const data = await authenticatedFetch(
        `/api/v1/trader/funding/requests/${id}/`,
        t
      );
      setRequest(data);
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.replace("/trader/login");
      } else if (err?.status === 404) {
        setError("الطلب غير موجود");
      } else {
        setError(formatAuthErrorPayload(err?.data, "حدث خطأ في تحميل البيانات"));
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

  if (error || !request) {
    return (
      <Container className="py-8">
        <Card className="p-6">
          <p className="text-red-600 mb-4">{error || "الطلب غير موجود"}</p>
          <Link href="/trader/funding/requests">
            <Button variant="secondary">العودة إلى القائمة</Button>
          </Link>
        </Card>
      </Container>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7FAFF]">
      <Container className="py-8">
      <div className="mb-8">
        <Link href="/trader/funding/requests">
          <Button variant="secondary" className="mb-4">
            ← العودة إلى القائمة
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2">تفاصيل طلب التمويل</h1>
        <p className="text-slate-600">معلومات تفصيلية عن طلب التمويل</p>
      </div>

      <Card className="p-6 max-w-3xl">
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <div className="text-sm text-slate-500 mb-1">رقم المرجع</div>
              <div className="text-lg font-bold">{request.reference_code || "—"}</div>
            </div>
            <Badge>{mapFundingStatus(request.status)}</Badge>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="text-sm text-slate-500 mb-1">المنصة</div>
              <div className="text-sm font-medium">
                {request.platform_name || "—"}
              </div>
            </div>
            <div>
              <div className="text-sm text-slate-500 mb-1">مبلغ التمويل (أساسي)</div>
              <div className="text-sm font-medium">
                {request.amount ? `${request.amount} ريال` : "—"}
              </div>
            </div>
            <div>
              <div className="text-sm text-slate-500 mb-1">تاريخ الإنشاء</div>
              <div className="text-sm font-medium">
                {formatDate(request.created_at)}
              </div>
            </div>
            <div>
              <div className="text-sm text-slate-500 mb-1">الحالة</div>
              <div className="text-sm font-medium">
                {mapFundingStatus(request.status)}
              </div>
            </div>
          </div>

          {request.reason && (
            <div>
              <div className="text-sm text-slate-500 mb-1">السبب</div>
              <div className="text-sm font-medium">{request.reason}</div>
            </div>
          )}

          {(request.installments_count != null ||
            request.service_fee_pct != null ||
            request.service_fee_amount != null ||
            request.total_payable != null ||
            request.installment_amount != null) && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <h3 className="text-sm font-bold text-slate-800">التكلفة والأقساط</h3>
              <p className="text-xs text-slate-500">
                رسوم الخدمة إدارية لمرة واحدة على أصل المبلغ؛ يُقسَّم الإجمالي المستحق على عدد الأقساط — بدون فائدة على الأقساط.
              </p>
              <div className="grid gap-3 md:grid-cols-2 text-sm">
                {request.installments_count != null && `${request.installments_count}`.trim() !== "" ? (
                  <div>
                    <div className="text-slate-500 mb-1">عدد الأقساط</div>
                    <div className="font-medium font-mono tabular-nums">
                      {formatInt(Number(request.installments_count))}
                    </div>
                  </div>
                ) : null}
                {request.service_fee_pct != null && `${request.service_fee_pct}`.trim() !== "" ? (
                  <div>
                    <div className="text-slate-500 mb-1">نسبة الرسوم (مرة واحدة)</div>
                    <div className="font-medium font-mono tabular-nums">{String(request.service_fee_pct)}%</div>
                  </div>
                ) : null}
                {request.service_fee_amount != null && `${request.service_fee_amount}`.trim() !== "" ? (
                  <div>
                    <div className="text-slate-500 mb-1">مبلغ الرسوم (مرة واحدة)</div>
                    <div className="font-medium font-mono tabular-nums">
                      {formatMoneySAR(String(request.service_fee_amount))}
                    </div>
                  </div>
                ) : null}
                {request.total_payable != null && `${request.total_payable}`.trim() !== "" ? (
                  <div>
                    <div className="text-slate-500 mb-1">الإجمالي المستحق</div>
                    <div className="font-medium font-mono tabular-nums">
                      {formatMoneySAR(String(request.total_payable))}
                    </div>
                  </div>
                ) : null}
                {request.installment_amount != null && `${request.installment_amount}`.trim() !== "" ? (
                  <div>
                    <div className="text-slate-500 mb-1">مبلغ كل قسط</div>
                    <div className="font-medium font-mono tabular-nums">
                      {formatMoneySAR(String(request.installment_amount))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {request.status === "DISBURSED" && (
            <div className="pt-4 border-t border-slate-200">
              <h3 className="text-lg font-bold mb-4">معلومات الإيداع</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {request.platform_txn_id && (
                  <div>
                    <div className="text-sm text-slate-500 mb-1">رقم المعاملة</div>
                    <div className="text-sm font-medium font-mono">
                      {request.platform_txn_id}
                    </div>
                  </div>
                )}
                {request.disbursed_at && (
                  <div>
                    <div className="text-sm text-slate-500 mb-1">تاريخ الإيداع</div>
                    <div className="text-sm font-medium">
                      {formatDate(request.disbursed_at)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>
      </Container>
    </div>
  );
}
