"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Badge from "@/app/_components/ui/Badge";
import Input from "@/app/_components/ui/Input";
import { API_BASE_URL } from "@/app/_lib/api";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { devBypassEnabled } from "@/app/_lib/runtime";
import { mockPartnerProfile, mockIntegration as mockIntegrationData } from "../_lib/devMock";
import {
  partnerAuthenticatedFetch,
  clearPartnerTokens,
  loadPartnerIntegration,
} from "../_lib/http";

type PartnerProfile = {
  display_name?: string;
  official_email?: string;
  status?: string; // PENDING / APPROVED
};

type Integration = {
  api_key_id?: string;
  auth_type?: string; // api_key
  is_active?: boolean;
  last_used_at?: string;
  webhook_url?: string;
  ip_allowlist?: string[];
};

type Secrets = {
  api_key_id: string;
  api_key_secret: string;
  webhook_signing_secret: string;
  auth_type?: string;
  is_active?: boolean;
};

function statusLabel(status?: string) {
  if (status === "PENDING") return "بانتظار الموافقة";
  if (status === "APPROVED") return "مفعل";
  return status || "—";
}

function formatDate(iso?: string) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("ar-SA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}

export default function PartnerIntegrationPage() {
  const router = useRouter();

  const [token, setToken] = useState<string | null>(null);
  const [hasRealToken, setHasRealToken] = useState(false);

  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [integration, setIntegration] = useState<Integration | null>(null);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const [generating, setGenerating] = useState(false);
  const [rotating, setRotating] = useState(false);

  const [secrets, setSecrets] = useState<Secrets | null>(null);
  const [copied, setCopied] = useState({
    api_key_id: false,
    api_key_secret: false,
    webhook_signing_secret: false,
  });

  // S2S Ping
  const [s2sSecret, setS2sSecret] = useState("");
  const [testingS2s, setTestingS2s] = useState(false);
  const [s2sResult, setS2sResult] = useState<any>(null);

  const [webhookUrlDraft, setWebhookUrlDraft] = useState("");
  const [ipAllowlistDraft, setIpAllowlistDraft] = useState("");
  const [savingIntegration, setSavingIntegration] = useState(false);
  const [sendingTestWebhook, setSendingTestWebhook] = useState(false);

  const canAct = hasRealToken && !!token;
  const isPending = profile?.status === "PENDING";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = localStorage.getItem("partner_access");

    if (!t) {
      if (!devBypassEnabled) {
        router.replace("/partner/login");
        return;
      }
      setProfile(mockPartnerProfile as PartnerProfile);
      setIntegration({
        ...mockIntegrationData,
        last_used_at: mockIntegrationData.last_used_at ?? undefined,
      } as Integration);
      setHasRealToken(false);
      setToken(null);
      setLoading(false);
      return;
    }

    setToken(t);
    setHasRealToken(true);
    load(t);
  }, [router]);

  async function load(t: string) {
    try {
      setLoading(true);
      setErrorMsg("");

      const [me, integRes] = await Promise.all([
        partnerAuthenticatedFetch("/api/v1/partner/me/", t),
        loadPartnerIntegration(t),
      ]);

      setProfile(me);
      if (integRes.ok) {
        const integ = integRes.integration as Integration | null;
        setIntegration(integ);
        setWebhookUrlDraft(integ?.webhook_url || "");
        setIpAllowlistDraft(
          Array.isArray(integ?.ip_allowlist) ? integ.ip_allowlist.join(", ") : ""
        );
      }
    } catch (e: any) {
      if (e?.status === 401) {
        clearPartnerTokens();
        router.replace("/partner/login");
        return;
      }
      setErrorMsg(formatAuthErrorPayload(e?.data, "حدث خطأ أثناء تحميل البيانات"));
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate() {
    if (!token || !canAct) return;
    setGenerating(true);
    setErrorMsg("");
    try {
      const data = await partnerAuthenticatedFetch("/api/v1/partner/integration/generate/", token, {
        method: "POST",
      });

      setSecrets({
        api_key_id: data.api_key_id,
        api_key_secret: data.api_key_secret,
        webhook_signing_secret: data.webhook_signing_secret,
        auth_type: data.auth_type,
        is_active: data.is_active,
      });

      setCopied({ api_key_id: false, api_key_secret: false, webhook_signing_secret: false });
      await load(token);
    } catch (e: any) {
      setErrorMsg(formatAuthErrorPayload(e?.data, "فشل توليد المفاتيح"));
    } finally {
      setGenerating(false);
    }
  }

  async function handleRotate() {
    if (!token || !canAct) return;
    setRotating(true);
    setErrorMsg("");
    try {
      const data = await partnerAuthenticatedFetch("/api/v1/partner/integration/rotate/", token, {
        method: "POST",
      });

      setSecrets({
        api_key_id: data.api_key_id,
        api_key_secret: data.api_key_secret,
        webhook_signing_secret: data.webhook_signing_secret,
        auth_type: data.auth_type,
        is_active: data.is_active,
      });

      setCopied({ api_key_id: false, api_key_secret: false, webhook_signing_secret: false });
      await load(token);
    } catch (e: any) {
      setErrorMsg(formatAuthErrorPayload(e?.data, "فشل تدوير المفاتيح"));
    } finally {
      setRotating(false);
    }
  }

  const allCopied =
    !!secrets && copied.api_key_id && copied.api_key_secret && copied.webhook_signing_secret;

  async function handleS2sPing() {
    if (!integration?.api_key_id || !s2sSecret) return;
    if (!canAct) return;

    setTestingS2s(true);
    setS2sResult(null);

    try {
      const url = `${API_BASE_URL}/api/v1/partner/s2s/ping/`;
      const res = await fetch(url, {
        method: "GET",
        headers: {
          "X-API-KEY-ID": integration.api_key_id,
          "X-API-KEY-SECRET": s2sSecret,
        },
      });

      const data = await res.json().catch(() => ({}));
      setS2sResult({ ok: res.ok, status: res.status, data });
    } catch (e: any) {
      setS2sResult({
        ok: false,
        status: "—",
        data: { error: formatAuthErrorPayload(e?.data, "تعذر الاتصال بالخادم") },
      });
    } finally {
      setTestingS2s(false);
    }
  }

  async function handleSaveIntegrationSettings() {
    if (!token || !canAct) return;
    setSavingIntegration(true);
    setErrorMsg("");
    try {
      const ip_allowlist = ipAllowlistDraft
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      await partnerAuthenticatedFetch("/api/v1/partner/integration/", token, {
        method: "PATCH",
        body: JSON.stringify({
          webhook_url: webhookUrlDraft.trim() || null,
          ip_allowlist,
        }),
      });
      await load(token);
    } catch (e: any) {
      setErrorMsg(formatAuthErrorPayload(e?.data, "فشل حفظ إعدادات الويبهوك"));
    } finally {
      setSavingIntegration(false);
    }
  }

  async function handleSendTestWebhook() {
    if (!token || !canAct) return;
    setSendingTestWebhook(true);
    setErrorMsg("");
    try {
      await partnerAuthenticatedFetch("/api/v1/partner/integration/send-test-webhook/", token, {
        method: "POST",
      });
      setErrorMsg("تم إرسال اختبار الويبهوك.");
      setTimeout(() => setErrorMsg(""), 4000);
      await load(token);
    } catch (e: any) {
      setErrorMsg(formatAuthErrorPayload(e?.data, "فشل إرسال اختبار الويبهوك"));
    } finally {
      setSendingTestWebhook(false);
    }
  }

  if (loading) {
    return <div className="py-10 text-slate-600">جاري التحميل...</div>;
  }

  return (
    <div className="py-8">
      {/* Dev banner is in PartnerShell */}

      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">التكامل</h1>
          <p className="text-slate-600 mt-2">
            توليد مفاتيح الربط وإدارة التكامل واختبار الاتصال (S2S).
          </p>
        </div>
        <Badge>{statusLabel(profile?.status)}</Badge>
      </div>

      {isPending && (
        <Card className="p-4 mb-6 bg-amber-50 border-amber-200">
          <div className="text-sm text-amber-800">
            حسابك بانتظار الموافقة — سيتم تفعيل التكامل تلقائياً بعد الموافقة.
          </div>
        </Card>
      )}

      {errorMsg && (
        <Card
          className={`p-4 mb-6 border ${
            errorMsg.includes("تم إرسال") ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
          }`}
        >
          <div
            className={`text-sm ${
              errorMsg.includes("تم إرسال") ? "text-green-800" : "text-red-800"
            }`}
          >
            {errorMsg}
          </div>
        </Card>
      )}

      {/* Integration Keys */}
      <Card className="p-6 mb-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold">مفاتيح الربط</h2>

          <div className="flex gap-2">
            {integration?.auth_type && <Badge>{integration.auth_type}</Badge>}
            {typeof integration?.is_active === "boolean" && (
              <Badge>{integration.is_active ? "نشط" : "غير نشط"}</Badge>
            )}
          </div>
        </div>

        {integration?.api_key_id ? (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-2">
                Public Key (api_key_id)
              </label>
              <div className="flex gap-2">
                <Input value={integration.api_key_id} readOnly className="font-mono text-xs bg-slate-50" />
                <Button
                  variant="secondary"
                  onClick={() => copyToClipboard(integration.api_key_id || "")}
                >
                  نسخ
                </Button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm text-slate-500">آخر استخدام</div>
                <div className="mt-1 text-sm font-medium text-slate-900">
                  {formatDate(integration.last_used_at)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm text-slate-500">ملاحظة</div>
                <div className="mt-1 text-sm text-slate-700">
                  المفتاح السري لا يُعرض هنا — يظهر فقط بعد (توليد/تدوير).
                </div>
              </div>
            </div>

            <Button
              variant="secondary"
              onClick={handleRotate}
              disabled={isPending || rotating || !hasRealToken}
              title={!hasRealToken ? "يتطلب تسجيل الدخول" : ""}
              className="border-red-300 text-red-700 hover:bg-red-50"
            >
              {rotating ? "جاري التدوير..." : "تدوير المفاتيح"}
            </Button>

            {!hasRealToken && (
              <p className="text-xs text-slate-500">
                يتطلب تسجيل الدخول لاختبار التكامل الحقيقي
              </p>
            )}
          </div>
        ) : (
          <div className="text-center py-10">
            <p className="text-slate-600 mb-4">لم يتم توليد المفاتيح بعد</p>
            <Button
              onClick={handleGenerate}
              disabled={isPending || generating || !hasRealToken}
              title={!hasRealToken ? "يتطلب تسجيل الدخول" : ""}
            >
              {generating ? "جاري التوليد..." : "توليد مفاتيح التكامل"}
            </Button>

            {!hasRealToken && (
              <p className="text-xs text-slate-500 mt-2">
                يتطلب تسجيل الدخول لاختبار التكامل الحقيقي
              </p>
            )}
          </div>
        )}
      </Card>

      {/* One-time secrets modal */}
      {secrets && (
        <Card className="p-6 mb-6 border-2 border-amber-300 bg-amber-50">
          <div className="mb-4">
            <div className="text-sm font-semibold text-amber-900">
              ⚠️ انسخ الآن — لن تظهر هذه المفاتيح مرة أخرى.
            </div>
            <div className="text-xs text-amber-800 mt-1">
              احفظ المفتاح السري وسر توقيع الويبهوك في مكان آمن.
            </div>
          </div>

          <div className="space-y-4">
            {/* api_key_id */}
            <div>
              <label className="block text-sm font-medium mb-2">معرّف المفتاح (Key ID)</label>
              <div className="flex gap-2">
                <Input value={secrets.api_key_id} readOnly className="font-mono text-xs bg-white" />
                <Button
                  variant="secondary"
                  onClick={() => {
                    copyToClipboard(secrets.api_key_id);
                    setCopied((p) => ({ ...p, api_key_id: true }));
                  }}
                >
                  {copied.api_key_id ? "✓" : "نسخ"}
                </Button>
              </div>
            </div>

            {/* api_key_secret */}
            <div>
              <label className="block text-sm font-medium mb-2">المفتاح السري</label>
              <div className="flex gap-2">
                <Input value={secrets.api_key_secret} readOnly type="password" className="font-mono text-xs bg-white" />
                <Button
                  variant="secondary"
                  onClick={() => {
                    copyToClipboard(secrets.api_key_secret);
                    setCopied((p) => ({ ...p, api_key_secret: true }));
                  }}
                >
                  {copied.api_key_secret ? "✓" : "نسخ"}
                </Button>
              </div>
            </div>

            {/* webhook_signing_secret */}
            <div>
              <label className="block text-sm font-medium mb-2">سر توقيع الويبهوك</label>
              <div className="flex gap-2">
                <Input value={secrets.webhook_signing_secret} readOnly type="password" className="font-mono text-xs bg-white" />
                <Button
                  variant="secondary"
                  onClick={() => {
                    copyToClipboard(secrets.webhook_signing_secret);
                    setCopied((p) => ({ ...p, webhook_signing_secret: true }));
                  }}
                >
                  {copied.webhook_signing_secret ? "✓" : "نسخ"}
                </Button>
              </div>
            </div>

            <div className="pt-4 border-t border-amber-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allCopied}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setCopied({
                        api_key_id: true,
                        api_key_secret: true,
                        webhook_signing_secret: true,
                      });
                    }
                  }}
                />
                <span className="text-sm text-amber-900">تم النسخ</span>
              </label>
            </div>

            <Button
              className="w-full"
              disabled={!allCopied}
              onClick={() => {
                setSecrets(null);
                setCopied({ api_key_id: false, api_key_secret: false, webhook_signing_secret: false });
              }}
            >
              إغلاق
            </Button>
          </div>
        </Card>
      )}

      {/* Webhook settings */}
      {integration?.api_key_id && (
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">إعدادات الويبهوك</h2>
          <p className="text-sm text-slate-600 mb-4">
            تحديث عنوان الويبهوك وقائمة عناوين IP المسموح بها عبر PATCH /api/v1/partner/integration/
          </p>
          <div className="space-y-4 max-w-2xl">
            <div>
              <label className="block text-sm font-medium mb-2">Webhook URL</label>
              <Input
                type="url"
                value={webhookUrlDraft}
                onChange={(e) => setWebhookUrlDraft(e.target.value)}
                placeholder="https://example.com/webhooks/wisyfinance"
                disabled={isPending || !canAct}
                className="font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">IP Allowlist (مفصولة بفاصلة)</label>
              <textarea
                value={ipAllowlistDraft}
                onChange={(e) => setIpAllowlistDraft(e.target.value)}
                rows={3}
                disabled={isPending || !canAct}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                placeholder="203.0.113.1, 198.51.100.2"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={handleSaveIntegrationSettings}
                disabled={isPending || savingIntegration || !canAct}
              >
                {savingIntegration ? "جاري الحفظ..." : "حفظ الإعدادات"}
              </Button>
              <Button
                variant="secondary"
                onClick={handleSendTestWebhook}
                disabled={isPending || sendingTestWebhook || !canAct}
              >
                {sendingTestWebhook ? "جاري الإرسال..." : "إرسال ويبهوك تجريبي"}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* S2S Ping */}
      <Card className="p-6">
        <h2 className="text-xl font-bold mb-2">اختبار الاتصال (S2S Ping)</h2>
        <p className="text-slate-600 mb-6 text-sm">
          هذا الاختبار يرسل طلب Server-to-Server باستخدام X-API-KEY-ID و X-API-KEY-SECRET.
        </p>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium mb-2">API Key ID</label>
            <Input
              value={integration?.api_key_id || "—"}
              readOnly
              className="font-mono text-xs bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">المفتاح السري (مؤقت للاختبار)</label>
            <Input
              type="password"
              value={s2sSecret}
              onChange={(e) => setS2sSecret(e.target.value)}
              placeholder="أدخل المفتاح السري للاختبار"
              disabled={!hasRealToken}
              className={!hasRealToken ? "bg-slate-50" : ""}
            />
          </div>
        </div>

        <div className="mt-4">
          <Button
            onClick={handleS2sPing}
            disabled={
              testingS2s ||
              !integration?.api_key_id ||
              !s2sSecret ||
              !hasRealToken
            }
            title={!hasRealToken ? "يتطلب تسجيل الدخول" : ""}
            className="w-full md:w-auto"
          >
            {testingS2s ? "جاري الاختبار..." : "اختبار Ping"}
          </Button>

          {!hasRealToken && (
            <div className="mt-2 text-xs text-slate-500">
              يتطلب تسجيل الدخول لاختبار التكامل الحقيقي
            </div>
          )}
        </div>

        {s2sResult && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-sm font-semibold mb-2">
              {s2sResult.ok ? "نجح" : "فشل"} ({s2sResult.status})
            </div>
            <pre className="text-xs font-mono whitespace-pre-wrap text-slate-700">
              {JSON.stringify(s2sResult.data, null, 2)}
            </pre>
          </div>
        )}
      </Card>
    </div>
  );
}
