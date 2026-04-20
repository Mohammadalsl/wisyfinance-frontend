"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Badge from "@/app/_components/ui/Badge";
import Input from "@/app/_components/ui/Input";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { mapTradingLinkStatus } from "@/app/trader/_lib/status";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";
import PlatformSelectionDetail from "@/app/trader/_components/PlatformSelectionDetail";
import { fetchApprovedPlatformsCatalog } from "@/app/trader/_lib/fetchApprovedPlatformsCatalog";
import {
  APPROVED_PLATFORMS_EMPTY_MESSAGE_AR,
  platformOptionLabel,
  type ApprovedPlatform,
} from "@/app/trader/_lib/approvedPlatformUi";
import { normalizeTraderTradingLinkList, tradingLinkPlatformId } from "@/app/trader/_lib/tradingLinkUi";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";

type TraderProfile = {
  preferred_platform_id?: string;
  [key: string]: any;
};

type TradingLink = {
  id?: string;
  platform_id?: string;
  platform_name?: string;
  status?: string;
  external_account_ref?: string;
  connected_at?: string;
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

export default function TraderTradingLinkPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const isDevMode = !hasRealToken;
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [links, setLinks] = useState<TradingLink[]>([]);
  const [approvedPlatforms, setApprovedPlatforms] = useState<ApprovedPlatform[]>([]);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [platformId, setPlatformId] = useState("");
  const [externalAccountRef, setExternalAccountRef] = useState("");

  const selectedApproved = useMemo((): ApprovedPlatform | null => {
    const id = platformId.trim();
    if (!id) return null;
    return approvedPlatforms.find((p) => String(p.id) === id) ?? null;
  }, [platformId, approvedPlatforms]);

  useEffect(() => {
    if (!hasRealToken) {
      let cancelled = false;
      (async () => {
        setLoading(true);
        setLinks([]);
        setProfile({});
        const list = await fetchApprovedPlatformsCatalog();
        if (cancelled) return;
        setApprovedPlatforms(list);
        setPlatformId(list.length ? String(list[0].id) : "");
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
    loadData(t);
  }, [router, hasRealToken]);

  async function loadData(t: string) {
    try {
      setLoading(true);
      const [profileData, linksData, list] = await Promise.all([
        authenticatedFetch("/api/v1/trader/me/", t),
        authenticatedFetch("/api/v1/trader/trading-link/", t).catch(() => []),
        fetchApprovedPlatformsCatalog(t),
      ]);

      setProfile(profileData);
      setLinks(normalizeTraderTradingLinkList(linksData) as TradingLink[]);
      setApprovedPlatforms(list);

      const pref = profileData?.preferred_platform_id?.toString()?.trim();
      if (pref && list.some((p) => String(p.id) === pref)) {
        setPlatformId(pref);
      } else if (list.length) {
        setPlatformId(String(list[0].id));
      } else {
        setPlatformId("");
      }
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.replace("/trader/login");
      } else {
        setError(formatAuthErrorPayload(err?.data, "حدث خطأ في تحميل البيانات"));
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleConnect() {
    if (!token) return;

    setConnecting(true);
    setError(null);
    setSuccess(null);

    try {
      await authenticatedFetch("/api/v1/trader/trading-link/connect/", token, {
        method: "POST",
        body: JSON.stringify({
          platform_id: parseInt(platformId, 10),
          external_account_ref: externalAccountRef.trim(),
        }),
      });

      setSuccess("تم ربط المنصة بنجاح");
      setExternalAccountRef("");
      await loadData(token);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.replace("/trader/login");
      } else {
        setError(formatAuthErrorPayload(err?.data, "حدث خطأ في الربط"));
      }
    } finally {
      setConnecting(false);
    }
  }

  if (loading && !isDevMode) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  const linkLabel = (link: TradingLink) => {
    const pid = tradingLinkPlatformId(link);
    if (pid) {
      const p = approvedPlatforms.find((x) => String(x.id) === pid);
      if (p) return platformOptionLabel(p);
    }
    return link.platform_name?.trim() || pid || "—";
  };

  return (
    <Container className="py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">ربط منصة التداول</h1>
        <p className="text-slate-600">ربط حسابك مع منصة التداول</p>
      </div>

      {error && (
        <Card className="p-4 mb-6 bg-red-50 border-red-200">
          <p className="text-sm text-red-800">{error}</p>
        </Card>
      )}

      {success && (
        <Card className="p-4 mb-6 bg-green-50 border-green-200">
          <p className="text-sm text-green-800">{success}</p>
        </Card>
      )}

      <Card className="p-6 mb-6">
        <h2 className="text-xl font-bold mb-4">ربط منصة جديدة</h2>
        {approvedPlatforms.length === 0 ? (
          <p className="text-sm text-slate-600" role="status">
            {APPROVED_PLATFORMS_EMPTY_MESSAGE_AR}
          </p>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">اختر المنصة</label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1677ff]"
                value={platformId}
                onChange={(e) => setPlatformId(e.target.value)}
              >
                {approvedPlatforms.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {platformOptionLabel(p)}
                  </option>
                ))}
              </select>
            </div>

            {selectedApproved ? (
              <PlatformSelectionDetail platform={selectedApproved} />
            ) : null}

            <div>
              <label className="block text-sm font-medium mb-2">مرجع الحساب الخارجي</label>
              <Input
                value={externalAccountRef}
                onChange={(e) => setExternalAccountRef(e.target.value)}
                placeholder="رقم الحساب في المنصة"
              />
            </div>

            <Button
              onClick={handleConnect}
              disabled={
                connecting ||
                isDevMode ||
                !token ||
                !platformId ||
                !externalAccountRef.trim() ||
                !approvedPlatforms.some((p) => String(p.id) === platformId)
              }
              className="w-full md:w-auto"
            >
              {connecting ? "جاري الربط..." : "ربط المنصة"}
            </Button>
            {isDevMode ? (
              <p className="text-xs text-slate-500">تسجيل الدخول مطلوب لتأكيد الربط.</p>
            ) : null}
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-bold mb-4">المنصات المربوطة</h2>

        {links.length === 0 ? (
          <p className="text-slate-600 text-sm">لا توجد منصات مربوطة</p>
        ) : (
          <div className="space-y-4">
            {links.map((link, idx) => (
              <Card
                key={
                  link.id != null && String(link.id).trim() !== ""
                    ? String(link.id)
                    : `tl-${tradingLinkPlatformId(link)}-${idx}`
                }
                className="p-4 border border-slate-200"
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <div className="text-sm text-slate-500 mb-1">المنصة</div>
                    <div className="text-sm font-medium">{linkLabel(link)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-500 mb-1">الحالة</div>
                    <Badge>{mapTradingLinkStatus(link.status)}</Badge>
                  </div>
                  <div>
                    <div className="text-sm text-slate-500 mb-1">مرجع الحساب</div>
                    <div className="text-sm font-medium font-mono">
                      {link.external_account_ref || "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-500 mb-1">تاريخ الربط</div>
                    <div className="text-sm font-medium">{formatDate(link.connected_at)}</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>
    </Container>
  );
}
