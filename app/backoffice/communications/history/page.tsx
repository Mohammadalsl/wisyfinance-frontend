"use client";

import { useCallback, useEffect, useState } from "react";
import Button from "@/app/_components/ui/Button";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import StaffByline from "../_components/StaffByline";
import ChannelBadge from "../_components/ChannelBadge";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import {
  listCommunicationHistory,
  type Channel,
  type CommunicationHistoryRow,
  type RecipientType,
} from "../_lib/communicationsApi";

export default function CommunicationsHistoryPage() {
  const [rows, setRows] = useState<CommunicationHistoryRow[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [recipientType, setRecipientType] = useState<RecipientType | "">("");
  const [channel, setChannel] = useState<Channel | "">("");
  const [staff, setStaff] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await listCommunicationHistory({
        recipient_type: recipientType || undefined,
        channel: channel || undefined,
        staff: staff.trim() || undefined,
        status: status.trim() || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      setRows(r.rows);
      setUnavailable(r.unavailable);
    } catch (e: unknown) {
      const data =
        typeof e === "object" && e && "data" in e
          ? (e as { data?: unknown }).data
          : undefined;
      setError(formatAuthErrorPayload(data, "فشل التحميل"));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [recipientType, channel, staff, status, dateFrom, dateTo]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-semibold">سجل التواصل</h2>
          <p className="text-sm text-slate-600">يظهر من أرسل وإلى من، مع القنوات والحالة.</p>
        </div>
        <Button variant="secondary" onClick={() => void load()} disabled={loading}>
          {loading ? "…" : "تحديث"}
        </Button>
      </div>

      <Card className="space-y-4 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">فلاتر رئيسية</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">موظف (مَن أرسل)</label>
            <Input value={staff} onChange={(e) => setStaff(e.target.value)} placeholder="اسم الموظف" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">القناة</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as Channel | "")}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">الكل</option>
              <option value="in_app">داخل التطبيق</option>
              <option value="email">بريد</option>
              <option value="sms">SMS</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">من تاريخ</label>
            <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} dir="ltr" className="text-left" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">إلى تاريخ</label>
            <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} dir="ltr" className="text-left" />
          </div>
        </div>
        <details className="text-sm">
          <summary className="cursor-pointer text-slate-600">فلاتر إضافية</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">نوع المستلم</label>
              <select
                value={recipientType}
                onChange={(e) => setRecipientType(e.target.value as RecipientType | "")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">الكل</option>
                <option value="trader">متداول</option>
                <option value="partner">شريك</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">الحالة</label>
              <Input value={status} onChange={(e) => setStatus(e.target.value)} placeholder="sent / failed" dir="ltr" />
            </div>
          </div>
        </details>
      </Card>

      {unavailable && (
        <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          واجهة السجل غير مفعّلة بعد. عند جاهزية{" "}
          <code className="rounded bg-white/70 px-1">GET /api/v1/backoffice/communications/history</code> ستُملأ الجداول تلقائياً.
        </Card>
      )}
      {error && <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</Card>}

      <Card className="overflow-x-auto">
        <table className="min-w-[900px] w-full border-collapse text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-3 text-right font-medium">المستلم</th>
              <th className="px-3 py-3 text-right font-medium">القنوات</th>
              <th className="px-3 py-3 text-right font-medium">الموضوع</th>
              <th className="px-3 py-3 text-right font-medium">الحالة</th>
              <th className="px-3 py-3 text-right font-medium">الوقت</th>
              <th className="px-3 py-3 text-right font-medium">أرسل بواسطة</th>
              <th className="px-3 py-3 text-right font-medium">آخر إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {!loading && rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-slate-500">
                  لا توجد سجلات في هذا العرض.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="px-3 py-3">
                    <div className="font-medium text-slate-900">{r.recipient_label}</div>
                    <div className="text-xs text-slate-500">
                      {r.recipient_type === "trader" ? "متداول" : "شريك"}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {r.channels.map((c) => (
                        <ChannelBadge key={c} channel={c} />
                      ))}
                    </div>
                  </td>
                  <td className="max-w-[220px] px-3 py-3 text-slate-800">{r.title}</td>
                  <td className="px-3 py-3 text-slate-700">{r.status}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600" dir="ltr">
                    {r.sent_at || "—"}
                  </td>
                  <td className="px-3 py-3">
                    <StaffByline name={r.sent_by_name} prefix="أرسل" />
                  </td>
                  <td className="max-w-[200px] px-3 py-3 text-xs text-slate-600">{r.last_action || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
