"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/app/_components/ui/Card";
import Badge from "@/app/_components/ui/Badge";
import {
  partnerAuthenticatedFetch,
  clearPartnerTokens,
} from "../../_lib/http";
import { formatMoneySAR } from "@/app/trader/_lib/format";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";

type FundingRow = {
  id?: string;
  reference_code?: string;
  amount?: string;
  status?: string;
  platform_fee_pct?: string;
  platform_fee_amount?: string;
  trader_name?: string;
  created_at?: string;
  [key: string]: any;
};

function statusAr(s?: string) {
  if (!s) return "—";
  const u = s.toUpperCase();
  if (u === "DISBURSED") return "تم الصرف";
  if (u === "APPROVED") return "موافق";
  if (u === "REJECTED") return "مرفوض";
  if (u === "SUBMITTED") return "مُرسل";
  return s;
}

export default function PartnerFundingRequestsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<FundingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = localStorage.getItem("partner_access");
    if (!t) {
      router.push("/partner/login");
      return;
    }
    (async () => {
      try {
        const data = await partnerAuthenticatedFetch("/api/v1/partner/funding/requests/", t);
        setRows(Array.isArray(data) ? data : []);
      } catch (e: any) {
        if (e?.status === 401) {
          clearPartnerTokens();
          router.push("/partner/login");
          return;
        }
        setError(formatAuthErrorPayload(e?.data, "تعذر تحميل الطلبات"));
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-600">جاري التحميل...</div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">طلبات التمويل</h1>
        <p className="text-slate-600 mb-8">
          عرض طلبات التمويل مع رسوم المنصة (حسب العقد).
        </p>

        {error && (
          <Card className="p-4 mb-6 bg-red-50 border-red-200">
            <p className="text-sm text-red-800">{error}</p>
          </Card>
        )}

        {rows.length === 0 ? (
          <Card className="p-8 text-center text-slate-600">لا توجد طلبات</Card>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => (
              <Card key={r.id || r.reference_code} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-sm font-semibold tabular-nums ltr">
                    {r.reference_code || "—"}
                  </span>
                  <Badge>{statusAr(r.status)}</Badge>
                </div>
                <div className="grid gap-2 md:grid-cols-2 text-sm">
                  <div>
                    <span className="text-slate-500">المبلغ: </span>
                    <span className="font-medium font-mono tabular-nums ltr">
                      {r.amount != null ? formatMoneySAR(r.amount) : "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">رسوم المنصة %: </span>
                    <span className="font-medium font-mono tabular-nums ltr">
                      {r.platform_fee_pct ?? "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">مبلغ رسوم المنصة: </span>
                    <span className="font-medium font-mono tabular-nums ltr">
                      {r.platform_fee_amount != null ? formatMoneySAR(r.platform_fee_amount) : "—"}
                    </span>
                  </div>
                  {r.trader_name && (
                    <div>
                      <span className="text-slate-500">المتداول: </span>
                      <span className="font-medium">{r.trader_name}</span>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
