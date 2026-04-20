"use client";

import { useState } from "react";
import Button from "@/app/_components/ui/Button";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import { getStaffDisplayName, getStaffId } from "@/app/backoffice/_lib/staffIdentity";
import RecipientPicker from "./RecipientPicker";
import StaffByline from "./StaffByline";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import {
  sendCommunication,
  type Channel,
  type RecipientSearchHit,
  type RecipientType,
  type Scope,
  type SegmentKey,
} from "../_lib/communicationsApi";

const SEGMENTS: { key: SegmentKey; label: string }[] = [
  { key: "approved", label: "معتمد" },
  { key: "due_tomorrow", label: "استحقاق غداً" },
  { key: "overdue", label: "متأخر" },
  { key: "pending_partners", label: "شركاء قيد المراجعة" },
  { key: "approved_partners", label: "شركاء معتمدون" },
];

export default function SendCommunicationForm() {
  const [recipientType, setRecipientType] = useState<RecipientType>("trader");
  const [scope, setScope] = useState<Scope>("single");
  const [selectedRecipients, setSelectedRecipients] = useState<RecipientSearchHit[]>([]);
  const [segments, setSegments] = useState<SegmentKey[]>([]);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [ctaText, setCtaText] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [channels, setChannels] = useState<Channel[]>(["in_app"]);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function toggleChannel(c: Channel) {
    setChannels((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  }

  function toggleSegment(key: SegmentKey) {
    setSegments((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!getStaffDisplayName().trim()) {
      setError("حدد اسمك في شريط الهوية أعلاه قبل الإرسال.");
      return;
    }
    if (channels.length === 0) {
      setError("اختر قناة واحدة على الأقل.");
      return;
    }
    if (scope === "single" && selectedRecipients.length !== 1) {
      setError("نطاق «مستلم واحد» يتطلب اختيار مستلم واحد.");
      return;
    }
    if (scope === "selected" && selectedRecipients.length === 0) {
      setError("اختر مستلمين من القائمة.");
      return;
    }
    if (scope === "filtered" && segments.length === 0) {
      setError("اختر فلتراً واحداً على الأقل للنطاق المفلتر.");
      return;
    }

    const recipientIds =
      scope === "all"
        ? []
        : scope === "filtered"
        ? []
        : selectedRecipients.map((r) => r.id);

    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      await sendCommunication({
        recipient_type: recipientType,
        scope,
        recipient_ids: recipientIds,
        segment_keys: scope === "filtered" ? segments : [],
        title: title.trim(),
        body: body.trim(),
        cta_text: ctaText.trim() || undefined,
        cta_url: ctaUrl.trim() || undefined,
        channels,
        staff_display_name: getStaffDisplayName(),
        staff_id: getStaffId() || undefined,
      });
      setMessage("تم إرسال الطلب إلى الخادم. تحقق من السجل بعد قليل.");
    } catch (err: unknown) {
      const data =
        typeof err === "object" && err && "data" in err
          ? (err as { data?: unknown }).data
          : undefined;
      setError(formatAuthErrorPayload(data, "فشل الإرسال."));
    } finally {
      setSubmitting(false);
    }
  }

  const showPicker = scope === "single" || scope === "selected";
  const pickerMulti = scope === "selected";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-lg font-semibold">تجربة الإرسال</h2>
          <StaffByline
            name={getStaffDisplayName() || "— (حدّد الهوية أعلاه)"}
            prefix="سيُنسب الإرسال إلى"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-800">نوع المستلم</p>
            <div className="flex gap-2">
              {(["trader", "partner"] as RecipientType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setRecipientType(t);
                    setSelectedRecipients([]);
                  }}
                  className={`rounded-xl border px-4 py-2 text-sm font-medium ${
                    recipientType === t
                      ? "border-[#1677ff] bg-[#1677ff]/10 text-[#1677ff]"
                      : "border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {t === "trader" ? "متداول" : "شريك"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-slate-800">نطاق الاستهداف</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["single", "مستلم واحد"],
                  ["selected", "محددون"],
                  ["all", "الكل"],
                  ["filtered", "بفلتر"],
                ] as [Scope, string][]
              ).map(([s, label]) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setScope(s);
                    if (s === "all" || s === "filtered") setSelectedRecipients([]);
                  }}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                    scope === s
                      ? "border-[#1677ff] bg-[#1677ff]/10 text-[#1677ff]"
                      : "border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {showPicker && (
          <RecipientPicker
            recipientType={recipientType}
            selected={selectedRecipients}
            onChange={setSelectedRecipients}
            multi={pickerMulti}
          />
        )}

        {scope === "filtered" && (
          <div>
            <p className="mb-2 text-sm font-medium text-slate-800">شرائح / فلاتر</p>
            <div className="flex flex-wrap gap-2">
              {SEGMENTS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleSegment(key)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                    segments.includes(key)
                      ? "border-[#1677ff] bg-[#1677ff]/10 text-[#1677ff]"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {scope === "all" && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950">
            سيتم استهداف جميع {recipientType === "trader" ? "المتداولين" : "الشركاء"} حسب سياسة الخادم. استخدم بحذر.
          </p>
        )}
      </Card>

      <Card className="space-y-4 p-5">
        <h3 className="text-base font-semibold">محتوى الرسالة</h3>
        <div>
          <label className="mb-1 block text-sm font-medium">العنوان</label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">النص</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            rows={6}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
          />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">نص الزر (اختياري)</label>
            <Input value={ctaText} onChange={(e) => setCtaText(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">رابط الزر (اختياري)</label>
            <Input value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} type="url" dir="ltr" className="text-left" />
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <h3 className="text-base font-semibold">القنوات</h3>
        <div className="flex flex-wrap gap-3">
          {(["in_app", "email", "sms"] as Channel[]).map((c) => (
            <label key={c} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={channels.includes(c)}
                onChange={() => toggleChannel(c)}
                className="rounded border-slate-300"
              />
              <span>
                {c === "in_app" ? "داخل التطبيق" : c === "email" ? "بريد إلكتروني" : "SMS"}
              </span>
            </label>
          ))}
        </div>
      </Card>

      {(message || error) && (
        <div
          className={`rounded-xl px-4 py-3 text-sm ${
            error ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-900"
          }`}
        >
          {error || message}
        </div>
      )}

      <Button type="submit" disabled={submitting} className="min-w-[200px]">
        {submitting ? "جاري الإرسال…" : "إرسال للمعالجة"}
      </Button>
    </form>
  );
}
