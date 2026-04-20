"use client";

import { useState } from "react";
import Button from "@/app/_components/ui/Button";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import {
  lookupOutreachRecipient,
  sendManualOutreachEmail,
  type OutreachRecipientType,
} from "../_lib/emailStudioApi";

type Recipient = {
  id?: string;
  email?: string;
  full_name?: string;
  phone?: string;
  [key: string]: unknown;
};

function getErrorMessage(error: unknown, fallback: string) {
  const data =
    typeof error === "object" && error && "data" in error
      ? (error as { data?: unknown }).data
      : undefined;
  return formatAuthErrorPayload(data, fallback);
}

export default function ManualOutreachPage() {
  const [recipientType, setRecipientType] = useState<OutreachRecipientType>("trader");
  const [recipientId, setRecipientId] = useState("");
  const [recipient, setRecipient] = useState<Recipient | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [loadingRecipient, setLoadingRecipient] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleLookupRecipient() {
    if (!recipientId.trim()) return;
    try {
      setLoadingRecipient(true);
      setError("");
      setSuccess("");
      const data = await lookupOutreachRecipient(recipientType, recipientId.trim());
      setRecipient(
        data && typeof data === "object" && !Array.isArray(data) ? (data as Recipient) : null
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err, "تعذر جلب بيانات المستلم."));
      setRecipient(null);
    } finally {
      setLoadingRecipient(false);
    }
  }

  async function handleSend() {
    if (!recipientId.trim() || !subject.trim() || !message.trim()) return;
    try {
      setSending(true);
      setError("");
      setSuccess("");
      await sendManualOutreachEmail({
        recipient_type: recipientType,
        recipient_id: recipientId.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSuccess("تم إرسال رسالة التواصل.");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "تعذر إرسال البريد."));
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold">تواصل يدوي</h2>
        <p className="text-sm text-slate-600">
          إرسال مباشر للمتداولين أو الشركاء مع جلب بيانات المستلم ومعاينة الرسالة.
        </p>
      </div>

      {(error || success) && (
        <Card className={`p-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
          {error || success}
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-4">
          <div>
            <label className="mb-1 block text-sm font-medium">نوع المستلم</label>
            <div className="flex gap-2">
              {(["trader", "partner"] as OutreachRecipientType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => setRecipientType(type)}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                    recipientType === type
                      ? "border-[#1677ff] bg-[#1677ff]/10 text-[#1677ff]"
                      : "border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {type === "trader" ? "متداول" : "شريك"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">معرّف المستلم</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                placeholder="المعرّف أو الرقم الداخلي"
                dir="ltr"
                className="font-mono text-left"
              />
              <Button variant="secondary" onClick={() => void handleLookupRecipient()} disabled={loadingRecipient || !recipientId.trim()}>
                {loadingRecipient ? "جاري الجلب…" : "جلب بيانات المستلم"}
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="mb-2 font-medium text-slate-900">بيانات المستلم</p>
            {recipient ? (
              <div className="space-y-1 text-slate-700">
                <p>الاسم: {String(recipient.full_name || "—")}</p>
                <p>البريد: {String(recipient.email || "—")}</p>
                <p>الجوال: {String(recipient.phone || "—")}</p>
              </div>
            ) : (
              <p className="text-slate-500">لم يتم تحميل مستلم بعد.</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">الموضوع</label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="موضوع الرسالة" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">نص الرسالة</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[200px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
              placeholder="اكتب نص الرسالة التي ستُرسل للمستلم…"
            />
          </div>

          <Button onClick={() => void handleSend()} disabled={sending || !recipientId.trim() || !subject.trim() || !message.trim()}>
            {sending ? "جاري الإرسال…" : "إرسال البريد"}
          </Button>
        </Card>

        <Card className="space-y-3 p-4">
          <h3 className="text-base font-semibold">معاينة الرسالة</h3>
          <p className="text-xs text-slate-600">
            تعرض المعاينة نص الرسالة النهائي باتجاه مناسب للعربية.
          </p>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 border-b border-slate-100 pb-2 text-sm font-semibold">{subject || "معاينة الموضوع"}</p>
            <div
              dir="rtl"
              className="text-[#0f172a]"
              style={{ fontFamily: "Arial, sans-serif", lineHeight: 1.6 }}
            >
              <p className="mt-0">
                مرحبا {recipient?.full_name ? String(recipient.full_name) : "عميلنا العزيز"}،
              </p>
              <p className="whitespace-pre-wrap">
                {message.trim() ? message : "اكتب الرسالة لمعاينتها هنا."}
              </p>
              <p>مع تحيات فريق WisyFinance.</p>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
