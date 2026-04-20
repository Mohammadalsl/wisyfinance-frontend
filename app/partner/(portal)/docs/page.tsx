"use client";

import { useMemo, useState } from "react";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Badge from "@/app/_components/ui/Badge";
import Button from "@/app/_components/ui/Button";

type DocSection = {
  id: string;
  title: string;
  body: React.ReactNode;
};

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {}
  }

  return (
    <div className="mt-3 max-w-full min-w-0 rounded-2xl border border-slate-200 bg-slate-950 text-slate-50 overflow-hidden">
      <div className="flex min-w-0 items-center justify-between gap-2 px-4 py-2 border-b border-white/10">
        <div className="text-xs text-slate-300">Code</div>
        <Button
          variant="secondary"
          onClick={copy}
          className="shrink-0 !py-1 !px-3 !text-xs !rounded-lg border-white/15 text-white hover:bg-white/10"
        >
          {copied ? "تم النسخ ✓" : "نسخ"}
        </Button>
      </div>
      <pre className="max-w-full min-w-0 overflow-x-auto p-4 text-xs leading-6">
        <code className="font-mono text-inherit whitespace-pre">{code}</code>
      </pre>
    </div>
  );
}

function InlineTable({
  rows,
}: {
  rows: { key: string; desc: string; note: string }[];
}) {
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
      <table className="min-w-[700px] w-full text-sm">
        <thead className="bg-slate-50">
          <tr className="text-right">
            <th className="p-3 font-semibold text-slate-700">العنصر</th>
            <th className="p-3 font-semibold text-slate-700">الوصف</th>
            <th className="p-3 font-semibold text-slate-700">ملاحظات أمان</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-slate-200">
              <td className="p-3 font-mono text-xs text-slate-800">{r.key}</td>
              <td className="p-3 text-slate-700">{r.desc}</td>
              <td className="p-3 text-slate-600">{r.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PartnerDocsPage() {
  const sections: DocSection[] = useMemo(
    () => [
      {
        id: "intro",
        title: "دليل استخدام المبرمجين — WisyFinance Partner API v1",
        body: (
          <div className="space-y-3 text-slate-700 leading-7">
            <p>
              هذا الدليل موجه لمطوري منصة التداول (الشريك) لربط منصتهم مع WisyFinance
              واستقبال التمويل داخل حسابات المتداولين.
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge>عملة: SAR</Badge>
              <Badge>UTC ISO-8601</Badge>
              <Badge>Webhook Signing v1</Badge>
              <Badge>S2S API Keys</Badge>
            </div>
            <div className="mt-2 text-sm text-slate-600">
              ملاحظة: الأمثلة أدناه تنطبق على Sandbox أو Production حسب إعداداتكم.
            </div>
          </div>
        ),
      },
      {
        id: "concepts",
        title: "0) مفاهيم أساسية",
        body: (
          <div className="space-y-3 text-slate-700 leading-7">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="font-semibold text-slate-900 mb-2">
                نوعان من الاتصال
              </div>
              <ul className="list-disc pr-6 space-y-2">
                <li>
                  <span className="font-semibold">S2S (منصة → ويسي فاينانس):</span>{" "}
                  منصتكم تستدعي WisyFinance عبر API Key.
                </li>
                <li>
                  <span className="font-semibold">Webhooks (منصة → ويسي فاينانس):</span>{" "}
                  منصتكم ترسل تأكيدات الحالة إلى WisyFinance بتوقيع v1.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="font-semibold text-slate-900 mb-2">
                صيغ البيانات
              </div>
              <ul className="list-disc pr-6 space-y-2">
                <li>العملة: SAR</li>
                <li>المبالغ: نص عشري مثل "5000.00"</li>
                <li>التواريخ: ISO-8601 بتوقيت UTC</li>
                <li>
                  مرجع الطلب:{" "}
                  <span className="font-mono text-xs">reference_code</span> مثل{" "}
                  <span className="font-mono text-xs">
                    WF-FND-YYYYMMDD-000001
                  </span>{" "}
                  (بادئة WisyFinance؛ قد تبقى مراجع قديمة بصيغة أخرى حتى اكتمال ترحيل الخادم)
                </li>
              </ul>
            </div>
          </div>
        ),
      },
      {
        id: "keys",
        title: "1) الحصول على مفاتيح الربط",
        body: (
          <div className="space-y-3 text-slate-700 leading-7">
            <p>
              من لوحة الشريك داخل WisyFinance يتم توليد مفاتيح الربط. بعض القيم تظهر مرة
              واحدة فقط عند التوليد/التدوير.
            </p>

            <InlineTable
              rows={[
                {
                  key: "api_key_id",
                  desc: "معرّف المفتاح (Key ID) — يظهر دائمًا.",
                  note: "غير حساس لوحده، لكنه لا يكفي بدون السر.",
                },
                {
                  key: "api_key_secret",
                  desc: "سر المفتاح — يظهر مرة واحدة عند التوليد/التدوير.",
                  note:
                    "خزّنه في خادم آمن فقط (ENV/Secrets Manager). لا تضعه في الواجهة أو Git.",
                },
                {
                  key: "webhook_signing_secret",
                  desc: "سر توقيع الويبهوك — يظهر مرة واحدة عند التوليد/التدوير.",
                  note: "يستخدم لتوقيع Webhooks (v1). خزّنه في الخادم فقط.",
                },
              ]}
            />
          </div>
        ),
      },
      {
        id: "s2s",
        title: "2) التوثيق S2S (Platform → WisyFinance)",
        body: (
          <div className="space-y-4 text-slate-700 leading-7">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="font-semibold text-slate-900 mb-2">
                الهيدرز المطلوبة
              </div>
              <div className="font-mono text-xs text-slate-800">
                X-API-KEY-ID: &lt;api_key_id&gt;
                <br />
                X-API-KEY-SECRET: &lt;api_key_secret&gt;
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="font-semibold text-slate-900 mb-2">
                اختبار الاتصال (Ping)
              </div>
              <div className="font-mono text-xs text-slate-800">
                GET /api/v1/partner/s2s/ping/
              </div>
              <div className="mt-3 text-sm text-slate-600">Response</div>
              <CodeBlock
                code={`{ "ok": true, "platform_id": 1, "name": "Rose Markets" }`}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="font-semibold text-slate-900 mb-2">
                أخطاء شائعة
              </div>
              <ul className="list-disc pr-6 space-y-2">
                <li>
                  <span className="font-semibold">401 Invalid API key:</span>{" "}
                  مفتاح/سر خاطئ أو secret قديم بعد Rotate.
                </li>
                <li>
                  <span className="font-semibold">403 Forbidden:</span> IP غير
                  مسموح (إذا فعّلت allowlist).
                </li>
              </ul>
            </div>
          </div>
        ),
      },
      {
        id: "signing",
        title: "3) Webhook Signing v1 (طريقتنا)",
        body: (
          <div className="space-y-4 text-slate-700 leading-7">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="font-semibold text-slate-900 mb-2">
                الهيدرز المطلوبة
              </div>
              <div className="font-mono text-xs text-slate-800">
                X-WisyFinance-Timestamp: &lt;unix seconds&gt;
                <br />
                X-WisyFinance-Signature: v1=&lt;hex_hmac&gt;
              </div>
              <p className="mt-3 text-sm text-slate-600 leading-6">
                التوافق الخلفي: إن اختلفت أسماء رؤوس التوقيع الفعلية عن{" "}
                <span className="font-mono text-xs">X-WisyFinance-*</span> في بيئتكم، فاستخدموا
                القيم التي يصدرها الخادم فعليًا عند التحقق أو الإرسال حتى يكتمل التوحيد مع
                المواصفات أعلاه.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="font-semibold text-slate-900 mb-2">
                خوارزمية التوقيع
              </div>
              <p className="text-sm text-slate-600">
                مهم: استخدم raw body كما هو دون إعادة تنسيق.
              </p>
              <CodeBlock
                code={`raw_body = JSON as-is (no reformat)
message  = f"{timestamp}.{raw_body}"
signature_hex = hex(hmac_sha256(webhook_signing_secret, message))
X-WisyFinance-Signature: v1={signature_hex}`}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="font-semibold text-slate-900 mb-2">
                شروط الأمان
              </div>
              <ul className="list-disc pr-6 space-y-2">
                <li>ارفض الطلب إذا كان timestamp أقدم من 300 ثانية (منع replay).</li>
                <li>استخدم مقارنة ثابتة (constant-time compare).</li>
                <li>لا تسجل الأسرار في logs.</li>
              </ul>
            </div>
          </div>
        ),
      },
      {
        id: "deposit",
        title: "4) تأكيد إيداع التمويل (Webhook: deposit.credited)",
        body: (
          <div className="space-y-4 text-slate-700 leading-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="font-semibold text-slate-900 mb-2">Endpoint</div>
              <div className="font-mono text-xs text-slate-800">
                POST /api/v1/webhooks/partner/deposit-credited/
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="font-semibold text-slate-900 mb-2">Body مثال</div>
              <CodeBlock
                code={`{
  "event": "deposit.credited",
  "platform_id": 1,
  "funding_request_id": 2,
  "trader_id": 1,
  "amount": "5000.00",
  "currency": "SAR",
  "reference_code": "WF-FND-20260117-000002",
  "platform_txn_id": "PLAT-TXN-002",
  "credited_at": "2026-01-17T10:00:00Z"
}`}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="font-semibold text-slate-900 mb-2">
                Responses متوقعة
              </div>
              <ul className="list-disc pr-6 space-y-2">
                <li>200 — {`{ "detail": "Disbursement confirmed." }`}</li>
                <li>400 — Missing signature headers / bad timestamp</li>
                <li>403 — invalid signature</li>
                <li>404 — Funding request not found</li>
              </ul>
              <p className="mt-2 text-sm text-slate-600">
                بعد نجاح هذا الويبهوك، يقوم WisyFinance بتحويل الطلب إلى DISBURSED وتسجيل
                platform_txn_id. حقل <span className="font-mono text-xs">amount</span> هنا
                يمثل مبلغ التمويل الأساسي المُودَع للمتداول؛ الرسوم الإدارية (مثل 2٪) تُحسب
                وتُعرض منفصلة في واجهات التمويل ولا تُخصم من هذا المبلغ.
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "send-example",
        title: "5) مثال توقيع وإرسال Webhook (Python)",
        body: (
          <div className="space-y-3 text-slate-700 leading-7">
            <p className="text-sm text-slate-600">
              استخدم data= لإرسال raw body دون تغيير التنسيق (لا تستخدم json= هنا).
            </p>
            <CodeBlock
              code={`import time, json, hmac, hashlib, requests

WEBHOOK_SECRET = "YOUR_webhook_signing_secret"
WISYFINANCE_URL = "https://<wisyfinance-domain>/api/v1/webhooks/partner/deposit-credited/"

payload = {
  "event": "deposit.credited",
  "platform_id": 1,
  "funding_request_id": 2,
  "trader_id": 1,
  "amount": "5000.00",
  "currency": "SAR",
  "reference_code": "WF-FND-20260117-000002",
  "platform_txn_id": "PLAT-TXN-002",
  "credited_at": "2026-01-17T10:00:00Z"
}

raw_body = json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
ts = str(int(time.time()))
msg = f"{ts}.{raw_body}".encode("utf-8")

sig = hmac.new(WEBHOOK_SECRET.encode("utf-8"), msg, hashlib.sha256).hexdigest()

headers = {
  "Content-Type": "application/json",
  "X-WisyFinance-Timestamp": ts,
  "X-WisyFinance-Signature": f"v1={sig}",
}

r = requests.post(WISYFINANCE_URL, data=raw_body.encode("utf-8"), headers=headers, timeout=15)
print(r.status_code, r.text)`}
            />
          </div>
        ),
      },
      {
        id: "verify-example",
        title: "6) مثال تحقق توقيع (Python/Flask)",
        body: (
          <div className="space-y-3 text-slate-700 leading-7">
            <CodeBlock
              code={`import hmac, hashlib, time, json
from flask import Flask, request, abort

app = Flask(__name__)
SECRET = "YOUR_webhook_signing_secret"
TOL = 300

@app.post("/webhooks/wisyfinance")
def handler():
    ts = request.headers.get("X-WisyFinance-Timestamp")
    sig_hdr = request.headers.get("X-WisyFinance-Signature", "")
    if not ts or not sig_hdr.startswith("v1="):
        abort(400, "missing headers")

    try:
        if abs(int(time.time()) - int(ts)) > TOL:
            abort(401, "stale timestamp")
    except ValueError:
        abort(400, "bad timestamp")

    provided = sig_hdr.split("v1=", 1)[1].strip()
    raw = request.get_data()  # bytes as-is
    msg = (f"{ts}.").encode("utf-8") + raw
    expected = hmac.new(SECRET.encode("utf-8"), msg, hashlib.sha256).hexdigest()

    if not hmac.compare_digest(provided, expected):
        abort(403, "invalid signature")

    payload = json.loads(raw.decode("utf-8"))
    return "ok", 200`}
            />
            <p className="text-sm text-slate-600">
              مهم: لا تقم بتحويل/تنسيق JSON قبل التحقق من التوقيع.
            </p>
          </div>
        ),
      },
      {
        id: "rotate",
        title: "7) إدارة المفاتيح (Rotate & Security)",
        body: (
          <div className="space-y-3 text-slate-700 leading-7">
            <ul className="list-disc pr-6 space-y-2">
              <li>
                عند تدوير الأسرار من لوحة الشريك في WisyFinance: حدّثوا api_key_secret و
                webhook_signing_secret فورًا على الخادم.
              </li>
              <li>لا تستخدموا secrets قديمة بعد rotate.</li>
              <li>فعّلوا IP allowlist داخل WisyFinance إن رغبتكم.</li>
            </ul>
          </div>
        ),
      },
      {
        id: "checklist",
        title: "8) قائمة تحقق الإطلاق (Go-Live Checklist)",
        body: (
          <div className="space-y-3 text-slate-700 leading-7">
            <ul className="list-disc pr-6 space-y-2">
              <li>حفظ الأسرار في خادم آمن (ENV/Secrets Manager).</li>
              <li>نجاح Ping S2S.</li>
              <li>نجاح إرسال deposit.credited بتوقيع v1 صحيح.</li>
              <li>تفعيل replay protection (timestamp tolerance).</li>
              <li>تسجيل logs داخل منصّتكم لأسباب الرفض/النجاح (بدون أسرار).</li>
              <li>خطة rotate دورية للأسرار.</li>
            </ul>
            <div className="pt-4 text-xs text-slate-500">
              © WisyFinance — Developer Guide v1 (Black & White)
            </div>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="bg-slate-50">
      <Container className="max-w-full py-6 sm:py-8 lg:max-w-[min(100%,80rem)]">
        {/*
          Grid uses dir="ltr" so column 1 is physically LEFT (away from the portal
          sidebar on the right). TOC + content children use dir="rtl" for Arabic.
          Without this, RTL flips grid columns and the TOC sits against the portal rail.
        */}
        <div
          className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-[minmax(240px,280px)_minmax(0,1fr)] lg:gap-x-8 lg:gap-y-6"
          dir="ltr"
        >
          <aside
            dir="rtl"
            className="order-1 min-w-0 max-w-full lg:sticky lg:top-24 lg:z-0 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:self-start"
          >
            <Card className="p-4">
              <div className="mb-3 font-semibold text-slate-900">
                محتويات الدليل
              </div>
              <nav className="space-y-1">
                {sections.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    {s.title}
                  </a>
                ))}
              </nav>

              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3">
                <div className="mb-2 text-xs text-slate-500">روابط مفيدة</div>
                <a
                  className="text-sm text-[#1677ff] hover:underline"
                  href="/api/docs/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Swagger /api/docs/
                </a>
              </div>
            </Card>
          </aside>

          <div dir="rtl" className="order-2 min-w-0 max-w-full space-y-6">
            {sections.map((s) => (
              <Card key={s.id} className="min-w-0 max-w-full p-4 sm:p-6">
                <section
                  id={s.id}
                  className="scroll-mt-[calc(4rem+2.5rem)] min-w-0"
                >
                  <h2 className="text-xl font-bold text-slate-900">
                    {s.title}
                  </h2>
                  <div className="mt-4 min-w-0">{s.body}</div>
                </section>
              </Card>
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
}
