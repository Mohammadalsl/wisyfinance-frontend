"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Button from "@/app/_components/ui/Button";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import StaffByline from "../_components/StaffByline";
import StaffIdentityBanner from "../_components/StaffIdentityBanner";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import {
  addInternalNote,
  listInternalNotes,
  type InternalNote,
  type RecipientType,
} from "../_lib/communicationsApi";
import { getStaffDisplayName, getStaffId } from "@/app/backoffice/_lib/staffIdentity";

function CommunicationsNotesContent() {
  const searchParams = useSearchParams();
  const [entityType, setEntityType] = useState<RecipientType>("trader");
  const [entityId, setEntityId] = useState("");
  const [notes, setNotes] = useState<InternalNote[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = searchParams.get("type");
    const id = searchParams.get("id");
    if (t === "partner" || t === "trader") setEntityType(t);
    if (id) setEntityId(id);
  }, [searchParams]);

  const load = useCallback(async () => {
    if (!entityId.trim()) {
      setNotes([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const r = await listInternalNotes(entityType, entityId.trim());
      setNotes(r.notes);
      setUnavailable(r.unavailable);
    } catch (e: unknown) {
      const data =
        typeof e === "object" && e && "data" in e
          ? (e as { data?: unknown }).data
          : undefined;
      setError(formatAuthErrorPayload(data, "فشل التحميل"));
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAdd() {
    if (!getStaffDisplayName().trim()) {
      setError("حدد اسمك في شريط الهوية أولاً.");
      return;
    }
    if (!entityId.trim() || !body.trim()) return;
    setSaving(true);
    setError("");
    try {
      await addInternalNote({
        entity_type: entityType,
        entity_id: entityId.trim(),
        body: body.trim(),
        staff_display_name: getStaffDisplayName(),
        staff_id: getStaffId() || undefined,
      });
      setBody("");
      await load();
    } catch (e: unknown) {
      const data =
        typeof e === "object" && e && "data" in e
          ? (e as { data?: unknown }).data
          : undefined;
      setError(formatAuthErrorPayload(data, "فشل الحفظ"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold">ملاحظات داخلية</h2>
        <p className="text-sm text-slate-600">مرئية للموظفين فقط — منفصلة عن رسائل العملاء.</p>
      </div>
      <StaffIdentityBanner />

      <Card className="space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-600">نوع الكيان</label>
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value as RecipientType)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="trader">متداول</option>
              <option value="partner">شريك</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs text-slate-600">معرّف الكيان</label>
            <div className="flex gap-2">
              <Input value={entityId} onChange={(e) => setEntityId(e.target.value)} placeholder="UUID أو معرّف النظام" dir="ltr" className="font-mono text-left" />
              <Button type="button" variant="secondary" onClick={() => void load()} disabled={loading}>
                تحميل
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {unavailable && (
        <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          واجهة الملاحظات غير مفعّلة بعد. عند جاهزية{" "}
          <code className="rounded bg-white/70 px-1">/api/v1/backoffice/communications/notes/</code> سيُعرض السجل.
        </Card>
      )}
      {error && <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</Card>}

      <Card className="space-y-3 p-4">
        <label className="text-sm font-medium">إضافة ملاحظة</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          placeholder="تدوين داخلي للفريق…"
        />
        <Button type="button" onClick={() => void handleAdd()} disabled={saving || !entityId.trim() || !body.trim()}>
          {saving ? "…" : "حفظ الملاحظة"}
        </Button>
      </Card>

      <Card className="divide-y divide-slate-100 p-0">
        {notes.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">لا ملاحظات بعد.</p>
        ) : (
          notes.map((n) => (
            <div key={n.id} className="space-y-2 p-4">
              <StaffByline name={n.author_name} prefix="أضافها" />
              <p className="whitespace-pre-wrap text-sm text-slate-800">{n.body}</p>
              <p className="text-xs text-slate-500" dir="ltr">
                {n.created_at}
              </p>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

export default function CommunicationsNotesPage() {
  return (
    <Suspense fallback={<div className="py-10 text-center text-slate-600">جاري التحميل…</div>}>
      <CommunicationsNotesContent />
    </Suspense>
  );
}
