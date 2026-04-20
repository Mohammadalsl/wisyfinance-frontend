"use client";

import { useCallback, useEffect, useState } from "react";
import Button from "@/app/_components/ui/Button";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import StaffByline from "@/app/backoffice/communications/_components/StaffByline";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { listAuditLog, type AuditRow } from "@/app/backoffice/communications/_lib/communicationsApi";

type Props = {
  title?: string;
  description?: string;
  fixedEntity?: { entity_type: "trader" | "partner"; entity_id: string };
  hideFilters?: boolean;
};

export default function AuditLogView({
  title = "سجل التدقيق",
  description = "الفاعل، الإجراء، الهدف، الوقت — لرؤية من قام بأي إجراء داخلي.",
  fixedEntity,
  hideFilters,
}: Props) {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actor, setActor] = useState("");
  const [actionType, setActionType] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await listAuditLog({
        actor: actor.trim() || undefined,
        action_type: actionType.trim() || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        entity_type: fixedEntity?.entity_type,
        entity_id: fixedEntity?.entity_id,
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
  }, [actor, actionType, dateFrom, dateTo, fixedEntity?.entity_id, fixedEntity?.entity_type]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      {!hideFilters && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-semibold">{title}</h1>
              <p className="text-sm text-slate-600">{description}</p>
            </div>
            <Button variant="secondary" onClick={() => void load()} disabled={loading}>
              تحديث
            </Button>
          </div>

          <Card className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-slate-600">الفاعل (موظف)</label>
              <Input value={actor} onChange={(e) => setActor(e.target.value)} placeholder="اسم الموظف" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">نوع الإجراء</label>
              <Input
                value={actionType}
                onChange={(e) => setActionType(e.target.value)}
                placeholder="مثال: communication_sent"
                dir="ltr"
                className="font-mono text-left text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">من تاريخ</label>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} dir="ltr" className="text-left" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">إلى تاريخ</label>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} dir="ltr" className="text-left" />
            </div>
          </Card>
        </>
      )}

      {hideFilters && (
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">سجل النشاط لهذا الكيان</h3>
          <Button variant="secondary" type="button" className="text-xs" onClick={() => void load()} disabled={loading}>
            تحديث
          </Button>
        </div>
      )}

      {unavailable && (
        <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          التدقيق غير متصل بعد. ربط{" "}
          <code className="rounded bg-white/70 px-1" dir="ltr">
            GET /api/v1/backoffice/communications/audit
          </code>
        </Card>
      )}
      {error && <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</Card>}

      <Card className="overflow-x-auto p-0">
        <table className="min-w-[800px] w-full border-collapse text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-3 text-right font-medium">الفاعل</th>
              <th className="px-3 py-3 text-right font-medium">الإجراء</th>
              <th className="px-3 py-3 text-right font-medium">الهدف</th>
              <th className="px-3 py-3 text-right font-medium">الوقت</th>
              <th className="px-3 py-3 text-right font-medium">ملخص</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {!loading && rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-slate-500">
                  لا توجد أحداث.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="px-3 py-3">
                    <StaffByline name={r.actor_name} prefix="بواسطة" />
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-800">{r.action_type}</td>
                  <td className="px-3 py-3 text-slate-700">{r.target}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600" dir="ltr">
                    {r.time || "—"}
                  </td>
                  <td className="max-w-[300px] px-3 py-3 text-slate-700">{r.summary}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
