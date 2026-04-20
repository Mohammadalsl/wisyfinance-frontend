"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Input from "@/app/_components/ui/Input";
import { API_BASE_URL } from "@/app/_lib/api";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { devBypassEnabled } from "@/app/_lib/runtime";
import { clearPartnerTokens } from "@/app/partner/(portal)/_lib/http";

type Integration = {
  api_key_id?: string;
  auth_type?: string;
  is_active?: boolean;
  webhook_url?: string;
  ip_allowlist?: string[];
  last_used_at?: string;
  [key: string]: any;
};

async function authenticatedFetch(
  path: string,
  token: string,
  options: RequestInit = {}
) {
  const url = `${API_BASE_URL}${path}`;
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    throw { status: 401, message: "غير مصرح" };
  }

  const contentType = res.headers.get("content-type") || "";
  let data: any = null;

  try {
    if (contentType.includes("application/json")) data = await res.json();
    else data = await res.text();
  } catch {
    data = null;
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

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}

export default function PartnerDevelopersPage() {
  const router = useRouter();

  const [partnerAccess, setPartnerAccess] = useState<string | null>(null);
  const [integration, setIntegration] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasRealToken, setHasRealToken] = useState(false);
  const [testEvent, setTestEvent] = useState("wisyfinance.test");
  const [testData, setTestData] = useState('{ "hello": "world" }');
  const [testResult, setTestResult] = useState<any>(null);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [s2sSecret, setS2sSecret] = useState("");
  const [s2sResult, setS2sResult] = useState<any>(null);
  const [testingS2s, setTestingS2s] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("partner_access");

    if (!token) {
      if (!devBypassEnabled) {
        router.replace("/partner/login");
        return;
      }
      const mockIntegration: Integration = {
        auth_type: "api_key",
        is_active: false,
        api_key_id: "pk_sandbox_xxxx",
        webhook_url: "",
        ip_allowlist: [],
        created_at: new Date().toISOString(),
        rotated_at: undefined,
        last_used_at: undefined,
      };
      setIntegration(mockIntegration);
      setLoading(false);
      setHasRealToken(false);
      return;
    }
    setPartnerAccess(token);
    setHasRealToken(true);
    loadData(token);
  }, [router]);

  async function loadData(token: string) {
    try {
      setLoading(true);
      let integrationData = null;
      try {
        integrationData = await authenticatedFetch("/api/v1/partner/integration/", token);
      } catch (e: any) {
        if (e?.status === 404) {
          integrationData = null;
        } else {
          throw e;
        }
      }
      setIntegration(integrationData);
    } catch (err: any) {
      if (err?.status === 401) {
        clearPartnerTokens();
        router.replace("/partner/login");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSendTestWebhook() {
    if (!partnerAccess || !hasRealToken) return;
    setTestingWebhook(true);
    setTestResult(null);
    try {
      let parsedData;
      try {
        parsedData = JSON.parse(testData);
      } catch {
        throw new Error("JSON غير صحيح");
      }

      const result = await authenticatedFetch(
        "/api/v1/partner/integration/send-test-webhook/",
        partnerAccess,
        {
          method: "POST",
          body: JSON.stringify({
            event: testEvent,
            data: parsedData,
          }),
        }
      );

      setTestResult({ success: true, data: result });
      await loadData(partnerAccess);
    } catch (err: any) {
      setTestResult({
        success: false,
        error: formatAuthErrorPayload(err?.data, "حدث خطأ في إرسال Webhook"),
      });
    } finally {
      setTestingWebhook(false);
    }
  }

  async function handleS2sPing() {
    if (!integration?.api_key_id || !s2sSecret || !hasRealToken) return;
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

      const contentType = res.headers.get("content-type") || "";
      let data: any = null;
      try {
        if (contentType.includes("application/json")) data = await res.json();
        else data = await res.text();
      } catch {
        data = null;
      }

      if (res.ok) {
        setS2sResult({ success: true, data, status: res.status });
      } else {
        setS2sResult({
          success: false,
          error: formatAuthErrorPayload(
            data,
            `تعذر إكمال الطلب (${res.status})`
          ),
          status: res.status,
        });
      }
    } catch (err: any) {
      setS2sResult({
        success: false,
        error: formatAuthErrorPayload(err?.data, "حدث خطأ في الاتصال"),
      });
    } finally {
      setTestingS2s(false);
    }
  }

  if (loading) {
    return (
      <main>
        <Container className="py-20 text-center text-slate-600">
          جاري التحميل...
        </Container>
      </main>
    );
  }

  return (
    <main>
      <Container className="py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">المطورون</h1>
          <p className="text-slate-600">
            أدوات المطورين واختبار التكامل
          </p>
        </div>

        {/* S2S Keys Section */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">مفاتيح S2S</h2>
          {integration?.api_key_id ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  المفتاح العام (api_key_id)
                </label>
                <div className="flex gap-2">
                  <Input
                    value={integration.api_key_id}
                    readOnly
                    className="font-mono text-xs"
                  />
                  <Button
                    variant="secondary"
                    onClick={() => {
                      copyToClipboard(integration.api_key_id || "");
                    }}
                  >
                    نسخ
                  </Button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  المفتاح السري (مؤقت للاختبار فقط — لا يُحفَظ)
                </label>
                <Input
                  type="password"
                  value={s2sSecret}
                  onChange={(e) => setS2sSecret(e.target.value)}
                  placeholder="أدخل المفتاح السري للاختبار"
                  className="font-mono text-xs"
                />
              </div>

              <Button
                onClick={handleS2sPing}
                disabled={!s2sSecret || testingS2s || !hasRealToken}
                className="w-full md:w-auto"
                title={!hasRealToken ? "متاح بعد تسجيل الدخول" : ""}
              >
                {testingS2s ? "جاري الاختبار..." : "اختبار Ping"}
              </Button>
              {!hasRealToken && (
                <p className="text-xs text-slate-500 mt-2">
                  يتطلب تسجيل الدخول لاختبار التكامل الحقيقي
                </p>
              )}

              {s2sResult && (
                <div
                  className={`p-4 rounded-lg mt-4 ${
                    s2sResult.success
                      ? "bg-green-50 border border-green-200"
                      : "bg-red-50 border border-red-200"
                  }`}
                >
                  <div className="text-sm font-semibold mb-2">
                    {s2sResult.success ? "✓ نجح الاختبار" : "✗ فشل الاختبار"}
                  </div>
                  {s2sResult.status && (
                    <div className="text-xs text-slate-600 mb-2">
                      Status: {s2sResult.status}
                    </div>
                  )}
                  <pre className="text-xs bg-white p-2 rounded overflow-auto">
                    {JSON.stringify(s2sResult.data || s2sResult.error, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <p className="text-slate-600">
              يجب توليد المفاتيح أولاً من صفحة{" "}
              <a href="/partner/integrations" className="text-[#1677ff] hover:underline">
                التكامل
              </a>
            </p>
          )}
        </Card>

        {/* Test Webhook Section */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">إرسال Webhook تجريبي</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">الحدث</label>
              <Input
                value={testEvent}
                onChange={(e) => setTestEvent(e.target.value)}
                placeholder="wisyfinance.test"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">JSON Data</label>
              <textarea
                value={testData}
                onChange={(e) => setTestData(e.target.value)}
                placeholder='{ "hello": "world" }'
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-[#1677ff]/20 font-mono min-h-[150px]"
              />
            </div>

            <Button
              onClick={handleSendTestWebhook}
              disabled={testingWebhook || !hasRealToken}
              className="w-full md:w-auto"
              title={!hasRealToken ? "متاح بعد تسجيل الدخول" : ""}
            >
              {testingWebhook ? "جاري الإرسال..." : "إرسال Webhook تجريبي"}
            </Button>
            {!hasRealToken && (
              <p className="text-xs text-slate-500 mt-2">
                يتطلب تسجيل الدخول لاختبار التكامل الحقيقي
              </p>
            )}

            {testResult && (
              <div
                className={`p-4 rounded-lg mt-4 ${
                  testResult.success
                    ? "bg-green-50 border border-green-200"
                    : "bg-red-50 border border-red-200"
                }`}
              >
                <div className="text-sm font-semibold mb-2">
                  {testResult.success ? "✓ تم الإرسال بنجاح" : "✗ فشل الإرسال"}
                </div>
                <pre className="text-xs bg-white p-2 rounded overflow-auto">
                  {JSON.stringify(testResult.data || testResult.error, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </Card>

        {/* Webhook Signing Documentation */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">توقيع Webhook</h2>
          <div className="space-y-4 text-sm text-slate-700">
            <p>
              عند استقبال Webhook من ويسي فاينانس، يجب التحقق من التوقيع للتأكد من صحة الطلب.
            </p>

            <div>
              <h3 className="font-semibold mb-2">Headers المطلوبة:</h3>
              <ul className="list-disc list-inside space-y-1 text-xs font-mono bg-slate-50 p-3 rounded">
                <li>X-WisyFinance-Timestamp: timestamp للطلب</li>
                <li>X-WisyFinance-Signature: v1=&lt;hmac&gt;</li>
              </ul>
              <p className="mt-2 text-xs text-slate-600">
                إن اختلفت أسماء رؤوس التوقيع عما هو موثَّق أعلاه في بيئتكم، استخدموا بالضبط ما
                يصدره خادم ويسي فاينانس عند التحقق حتى تتطابق أسماء الرؤوس مع الوثائق الرسمية.
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">خطوات التحقق:</h3>
              <ol className="list-decimal list-inside space-y-2 text-xs">
                <li>
                  أنشئ payload: <code className="bg-slate-100 px-1 rounded">{"{timestamp}.{raw_body}"}</code>
                </li>
                <li>
                  احسب HMAC-SHA256: <code className="bg-slate-100 px-1 rounded">hex(hmac_sha256(webhook_signing_secret, payload))</code>
                </li>
                <li>
                  قارن النتيجة مع <code className="bg-slate-100 px-1 rounded">X-WisyFinance-Signature</code>
                </li>
                <li>
                  <strong>مهم:</strong> يجب استخدام RAW body bytes بالضبط (لا JSON.parse قبل التحقق)
                </li>
              </ol>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-3 rounded text-xs">
              <strong>⚠️ تحذير:</strong> يجب التحقق من التوقيع في كل طلب Webhook لتأمين التكامل.
            </div>
          </div>
        </Card>
      </Container>
    </main>
  );
}
