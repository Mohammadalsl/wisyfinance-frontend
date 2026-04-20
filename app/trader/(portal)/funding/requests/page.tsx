"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Badge from "@/app/_components/ui/Badge";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { mapFundingStatus } from "@/app/trader/_lib/status";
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

export default function TraderFundingRequestsPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<FundingRequest[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [isDevMode, setIsDevMode] = useState(false);

  useEffect(() => {
    if (!hasRealToken) {
      setIsDevMode(true);
      setRequests([]);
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
      const data = await authenticatedFetch("/api/v1/trader/funding/requests/", t);
      setRequests(Array.isArray(data) ? data : []);
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.replace("/trader/login");
      }
    } finally {
      setLoading(false);
    }
  }

  const filteredRequests =
    filter === "all"
      ? requests
      : requests.filter((r) => r.status?.toLowerCase() === filter.toLowerCase());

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
        <h1 className="text-3xl font-bold mb-2">طلبات التمويل</h1>
        <p className="text-slate-600">عرض جميع طلبات التمويل</p>
      </div>

      <div className="flex gap-2 mb-6">
        <Button
          variant={filter === "all" ? "primary" : "secondary"}
          onClick={() => setFilter("all")}
          className="text-sm"
        >
          الكل
        </Button>
        <Button
          variant={filter === "submitted" ? "primary" : "secondary"}
          onClick={() => setFilter("submitted")}
          className="text-sm"
        >
          قيد المراجعة
        </Button>
        <Button
          variant={filter === "approved" ? "primary" : "secondary"}
          onClick={() => setFilter("approved")}
          className="text-sm"
        >
          موافق عليها
        </Button>
        <Button
          variant={filter === "disbursed" ? "primary" : "secondary"}
          onClick={() => setFilter("disbursed")}
          className="text-sm"
        >
          مودعة
        </Button>
        <Button
          variant={filter === "rejected" ? "primary" : "secondary"}
          onClick={() => setFilter("rejected")}
          className="text-sm"
        >
          مرفوضة
        </Button>
      </div>

      {filteredRequests.length === 0 ? (
        <Card className="p-6">
          <p className="text-slate-600 text-sm text-center">
            لا توجد طلبات تمويل
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((request) => (
            <Link
              key={request.id || request.reference_code}
              href={`/trader/funding/requests/${request.id || request.reference_code}`}
            >
              <Card className="p-4 border border-slate-200 hover:border-[#1677ff] transition-colors cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-sm font-medium text-slate-900">
                        {request.reference_code || "—"}
                      </span>
                      <Badge>{mapFundingStatus(request.status)}</Badge>
                    </div>
                    <div className="grid gap-2 md:grid-cols-3 text-sm">
                      <div>
                        <span className="text-slate-500">المنصة: </span>
                        <span className="font-medium">
                          {request.platform_name || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">مبلغ التمويل (أساسي): </span>
                        <span className="font-medium">
                          {request.amount ? `${request.amount} ريال` : "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">التاريخ: </span>
                        <span className="font-medium">
                          {formatDate(request.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {request.status === "DISBURSED" && (
                  <div className="mt-3 pt-3 border-t border-slate-200">
                    <div className="grid gap-2 md:grid-cols-2 text-sm">
                      {request.platform_txn_id && (
                        <div>
                          <span className="text-slate-500">رقم المعاملة: </span>
                          <span className="font-medium font-mono">
                            {request.platform_txn_id}
                          </span>
                        </div>
                      )}
                      {request.disbursed_at && (
                        <div>
                          <span className="text-slate-500">تاريخ الإيداع: </span>
                          <span className="font-medium">
                            {formatDate(request.disbursed_at)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            </Link>
          ))}
        </div>
      )}
      </Container>
    </div>
  );
}
