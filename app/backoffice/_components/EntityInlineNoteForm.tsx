"use client";

import { useState } from "react";
import Button from "@/app/_components/ui/Button";
import { getStaffDisplayName, getStaffId } from "@/app/backoffice/_lib/staffIdentity";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import {
  addInternalNote,
  type RecipientType,
} from "@/app/backoffice/communications/_lib/communicationsApi";

export default function EntityInlineNoteForm({
  entityType,
  entityId,
  onSaved,
}: {
  entityType: RecipientType;
  entityId: string;
  onSaved: () => void;
}) {
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function submit() {
    if (!getStaffDisplayName().trim()) {
      setErr("حدد اسمك من صفحة الإرسال أو شريط الهوية.");
      return;
    }
    if (!body.trim()) return;
    setSaving(true);
    setErr("");
    try {
      await addInternalNote({
        entity_type: entityType,
        entity_id: entityId,
        body: body.trim(),
        staff_display_name: getStaffDisplayName(),
        staff_id: getStaffId() || undefined,
      });
      setBody("");
      onSaved();
    } catch (e: unknown) {
      const data =
        typeof e === "object" && e && "data" in e
          ? (e as { data?: unknown }).data
          : undefined;
      setErr(formatAuthErrorPayload(data, "فشل الحفظ"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      <p className="text-xs font-medium text-slate-700">ملاحظة داخلية سريعة</p>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
        placeholder="مرئية للموظفين فقط…"
      />
      {err ? <p className="text-xs text-red-600">{err}</p> : null}
      <Button type="button" className="text-xs" disabled={saving || !body.trim()} onClick={() => void submit()}>
        {saving ? "…" : "إضافة باسم الموظف"}
      </Button>
    </div>
  );
}
