"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Badge from "@/app/_components/ui/Badge";
import Input from "@/app/_components/ui/Input";
import { API_BASE_URL } from "@/app/_lib/api";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { devBypassEnabled } from "@/app/_lib/runtime";
import { mockPartnerProfile, mockIntegration } from "../_lib/devMock";
import { clearPartnerTokens, loadPartnerIntegration } from "../_lib/http";

type PartnerProfile = {
  status?: string; // PENDING / APPROVED
  display_name?: string;
};

type Integration = {
  webhook_url?: string;
  ip_allowlist?: string[];
};

async function authedFetch(path: string, token: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(url, { ...options, headers });

  const contentType = res.headers.get("content-type") || "";
  let data: any = null;
  try {
    if (contentType.includes("application/json")) data = await res.json();
    else data = await res.text();
  } catch {
    data = null;
  }

  if (res.status === 401) {
    const err: any = new Error("غير مصرح");
    err.status = 401;
    throw err;
  }

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && (data.detail || data.message)) ||
      (typeof data === "string" && data.trim()) ||
      `Request failed (${res.status})`;
    const err: any = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

/** Webhook test tool: require syntactically valid JSON that parses to a plain object (not array/primitive). */
function parseWebhookTestPayload(raw: string):
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      error:
        "أدخل حمولة JSON: يجب أن يكون الحقل Data كائنًا `{ ... }` (يمكن أن يكون `{}`).",
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error:
        "صيغة JSON غير صالحة. صحّح النص أو استخدم كائنًا مثل `{ \"hello\": \"world\" }` — لا يُسمح بإرسال نص غير JSON.",
    };
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      error:
        "يجب أن تكون Data كائن JSON فقط `{ ... }`، وليس مصفوفة `[...]` أو نصًا أو رقمًا أو قيمة null.",
    };
  }
  return { ok: true, data: parsed as Record<string, unknown> };
}

function statusLabel(status?: string) {
  if (status === "PENDING") return "بانتظار الموافقة";
  if (status === "APPROVED") return "مفعل";
  return status || "—";
}

export default function PartnerWebhooksPage() {
  const router = useRouter();

  const [token, setToken] = useState<string | null>(null);
  const [hasRealToken, setHasRealToken] = useState(false);

  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [integration, setIntegration] = useState<Integration | null>(null);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [webhookUrl, setWebhookUrl] = useState("");
  const [ipAllowlist, setIpAllowlist] = useState("");

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Test webhook
  const [testEvent, setTestEvent] = useState("wisyfinance.test");
  const [testData, setTestData] = useState('{ "hello": "world" }');
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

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
      setIntegration({ webhook_url: mockIntegration.webhook_url, ip_allowlist: mockIntegration.ip_allowlist });
      setWebhookUrl(mockIntegration.webhook_url);
      setIpAllowlist(mockIntegration.ip_allowlist.join(", "));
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
      setMsg(null);

      const [me, integRes] = await Promise.all([
        authedFetch("/api/v1/partner/me/", t),
        loadPartnerIntegration(t),
      ]);

      setProfile(me);
      if (integRes.ok) {
        const integ = integRes.integration as Integration | null;
        setIntegration(integ);
        setWebhookUrl(integ?.webhook_url || "");
        setIpAllowlist(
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

  async function handleSave() {
    if (!token || !canAct) return;

    setSaving(true);
    setMsg(null);

    try {
      const ipList = ipAllowlist
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);

      await authedFetch("/api/v1/partner/integration/", token, {
        method: "PATCH",
        body: JSON.stringify({
          webhook_url: webhookUrl,
          ip_allowlist: ipList,
        }),
      });

      setMsg({ type: "success", text: "تم حفظ الإعدادات بنجاح" });
      await load(token);
      setTimeout(() => setMsg(null), 2500);
    } catch (e: any) {
      if (e?.status === 401) {
        clearPartnerTokens();
        router.replace("/partner/login");
        return;
      }
      setMsg({
        type: "error",
        text: formatAuthErrorPayload(e?.data, "فشل حفظ الإعدادات"),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSendTest() {
    if (!token || !canAct) return;
    setTestResult(null);

    const parsedPayload = parseWebhookTestPayload(testData);
    if (!parsedPayload.ok) {
      setTestResult({ ok: false, error: parsedPayload.error });
      return;
    }

    setSendingTest(true);
    try {
      const res = await authedFetch("/api/v1/partner/integration/send-test-webhook/", token, {
        method: "POST",
        body: JSON.stringify({ event: testEvent, data: parsedPayload.data }),
      });

      setTestResult({ ok: true, data: res });
      await load(token);
    } catch (e: any) {
      setTestResult({
        ok: false,
        error: formatAuthErrorPayload(e?.data, "فشل الإرسال"),
        status: e?.status,
      });
    } finally {
      setSendingTest(false);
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
          <h1 className="text-3xl font-bold">Webhooks</h1>
          <p className="text-slate-600 mt-2">
            إعداد Webhook URL و IP Allowlist واختبار الإرسال.
          </p>
        </div>
        <Badge>{statusLabel(profile?.status)}</Badge>
      </div>

      {isPending && (
        <Card className="p-4 mb-6 bg-amber-50 border-amber-200">
          <div className="text-sm text-amber-800">
            حسابك بانتظار الموافقة — بعض عمليات التكامل قد تكون محدودة حالياً.
          </div>
        </Card>
      )}

      {errorMsg && (
        <Card className="p-4 mb-6 bg-red-50 border-red-200">
          <div className="text-sm text-red-800">{errorMsg}</div>
        </Card>
      )}

      {msg && (
        <Card
          className={`p-4 mb-6 ${
            msg.type === "success"
              ? "bg-green-50 border-green-200"
              : "bg-red-50 border-red-200"
          }`}
        >
          <div
            className={`text-sm font-medium ${
              msg.type === "success" ? "text-green-800" : "text-red-800"
            }`}
          >
            {msg.text}
          </div>
        </Card>
      )}

      {/* Settings */}
      <Card className="p-6 mb-6">
        <h2 className="text-xl font-bold mb-6">إعدادات Webhook والأمان</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Webhook URL</label>
            <Input
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://partner.com/webhooks/wisyfinance"
              disabled={!hasRealToken}
              className={!hasRealToken ? "bg-slate-50" : ""}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              IP Allowlist (مفصولة بفواصل)
            </label>
            <textarea
              value={ipAllowlist}
              onChange={(e) => setIpAllowlist(e.target.value)}
              placeholder="192.168.1.1, 10.0.0.1, 5.6.7.0/24"
              disabled={!hasRealToken}
              className={`w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 min-h-[110px] ${
                !hasRealToken ? "bg-slate-50" : "bg-white"
              }`}
            />
            <div className="mt-2 text-xs text-slate-500">
              اختياري — اتركه فارغاً للسماح للجميع (غير مفضل للإنتاج).
            </div>
          </div>

          <Button
            onClick={handleSave}
            disabled={saving || !hasRealToken || !canAct}
            title={!hasRealToken ? "يتطلب تسجيل الدخول" : ""}
            className="w-full md:w-auto"
          >
            {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
          </Button>

          {!hasRealToken && (
            <div className="text-xs text-slate-500">
              يتطلب تسجيل الدخول لاختبار التكامل الحقيقي
            </div>
          )}
        </div>
      </Card>

      {/* Test Webhook */}
      <Card className="p-6">
        <h2 className="text-xl font-bold mb-2">اختبار الإرسال</h2>
        <p className="text-slate-600 text-sm mb-6">
          يرسل ويسي فاينانس Webhook تجريبي إلى Webhook URL المسجل لديك.
        </p>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium mb-2">Event</label>
            <Input
              value={testEvent}
              onChange={(e) => setTestEvent(e.target.value)}
              placeholder="wisyfinance.test"
              disabled={!hasRealToken}
              className={!hasRealToken ? "bg-slate-50" : ""}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-2">Data (JSON object)</label>
            <p className="mb-2 text-xs text-slate-500">
              مطلوب: كائن JSON صالح فقط <code className="rounded bg-slate-100 px-1">{"{ ... }"}</code> — لا مصفوفات ولا قيم بسيطة.
            </p>
            <textarea
              value={testData}
              onChange={(e) => {
                setTestData(e.target.value);
                setTestResult(null);
              }}
              disabled={!hasRealToken}
              className={`w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20 font-mono min-h-[140px] ${
                !hasRealToken ? "bg-slate-50" : "bg-white"
              }`}
            />
          </div>
        </div>

        <div className="mt-4">
          <Button
            onClick={handleSendTest}
            disabled={sendingTest || !hasRealToken || !canAct}
            title={!hasRealToken ? "يتطلب تسجيل الدخول" : ""}
            className="w-full md:w-auto"
          >
            {sendingTest ? "جاري الإرسال..." : "إرسال Webhook تجريبي"}
          </Button>

          {!hasRealToken && (
            <div className="mt-2 text-xs text-slate-500">
              يتطلب تسجيل الدخول لاختبار التكامل الحقيقي
            </div>
          )}
        </div>

        {testResult && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-sm font-semibold mb-2">
              {testResult.ok ? "نجح" : "فشل"} {testResult.status ? `(${testResult.status})` : ""}
            </div>

            <pre className="text-xs font-mono whitespace-pre-wrap text-slate-700">
              {testResult.ok
                ? JSON.stringify(testResult.data, null, 2)
                : JSON.stringify({ error: testResult.error }, null, 2)}
            </pre>
          </div>
        )}
      </Card>
    </div>
  );
}
