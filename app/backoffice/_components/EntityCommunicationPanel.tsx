"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Card from "@/app/_components/ui/Card";
import StaffByline from "@/app/backoffice/communications/_components/StaffByline";
import {
  getEntityCommunicationSummary,
  listAuditLog,
  listInternalNotes,
  type AuditRow,
  type InternalNote,
  type RecipientType,
} from "@/app/backoffice/communications/_lib/communicationsApi";
import EntityInlineNoteForm from "./EntityInlineNoteForm";

type Props = {
  entityType: RecipientType;
  entityId: string;
  title: string;
};

export default function EntityCommunicationPanel({ entityType, entityId, title }: Props) {
  const [summaryUnavailable, setSummaryUnavailable] = useState(false);
  const [lastTitle, setLastTitle] = useState<string | undefined>();
  const [lastAt, setLastAt] = useState<string | undefined>();
  const [lastNotif, setLastNotif] = useState<string | undefined>();
  const [lastNotifAt, setLastNotifAt] = useState<string | undefined>();
  const [lastBy, setLastBy] = useState<string | undefined>();
  const [lastAction, setLastAction] = useState<string | undefined>();

  const [notes, setNotes] = useState<InternalNote[]>([]);
  const [notesUnavailable, setNotesUnavailable] = useState(false);

  const [activity, setActivity] = useState<AuditRow[]>([]);
  const [activityUnavailable, setActivityUnavailable] = useState(false);

  const reloadNotes = useCallback(() => {
    void listInternalNotes(entityType, entityId).then((n) => {
      setNotesUnavailable(n.unavailable);
      setNotes(n.notes.slice(0, 5));
    });
  }, [entityType, entityId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const s = await getEntityCommunicationSummary(entityType, entityId);
      if (!alive) return;
      setSummaryUnavailable(s.unavailable);
      if (s.summary) {
        setLastTitle(s.summary.last_communication_title);
        setLastAt(s.summary.last_communication_at);
        setLastNotif(s.summary.last_notification_title);
        setLastNotifAt(s.summary.last_notification_at);
        setLastBy(s.summary.last_sent_by_name);
        setLastAction(s.summary.last_action_summary);
      }
    })();
    return () => {
      alive = false;
    };
  }, [entityType, entityId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const n = await listInternalNotes(entityType, entityId);
      if (!alive) return;
      setNotesUnavailable(n.unavailable);
      setNotes(n.notes.slice(0, 5));
    })();
    return () => {
      alive = false;
    };
  }, [entityType, entityId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const a = await listAuditLog({ entity_type: entityType, entity_id: entityId });
      if (!alive) return;
      setActivityUnavailable(a.unavailable);
      setActivity(a.rows.slice(0, 12));
    })();
    return () => {
      alive = false;
    };
  }, [entityType, entityId]);

  const notesHref =
    entityType === "trader"
      ? `/backoffice/communications/notes?type=trader&id=${encodeURIComponent(entityId)}`
      : `/backoffice/communications/notes?type=partner&id=${encodeURIComponent(entityId)}`;

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">آخر نشاط تواصل</h3>
        {summaryUnavailable ? (
          <p className="text-xs text-amber-800">
            ملخص الكيان غير متصل بعد (endpoint الملخص). الحقول أدناه تعمل بعد ربط الخادم.
          </p>
        ) : null}
        <dl className="space-y-2 text-sm">
          <div className="flex flex-col gap-0.5 border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">آخر رسالة / موضوع</dt>
            <dd className="font-medium text-slate-900">{lastTitle || "—"}</dd>
            <dd className="text-xs text-slate-500" dir="ltr">{lastAt || ""}</dd>
          </div>
          <div className="flex flex-col gap-0.5 border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">آخر إشعار داخل التطبيق</dt>
            <dd className="font-medium text-slate-900">{lastNotif || "—"}</dd>
            <dd className="text-xs text-slate-500" dir="ltr">{lastNotifAt || ""}</dd>
          </div>
          <div className="flex flex-col gap-0.5 border-b border-slate-100 pb-2">
            <dt className="text-xs text-slate-500">آخر مَن أرسل</dt>
            <dd>
              <StaffByline name={lastBy || "—"} prefix="" />
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-slate-500">آخر إجراء</dt>
            <dd className="text-slate-800">{lastAction || "—"}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-slate-500">الملف: {title}</p>
      </Card>

      <Card className="p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">ملاحظات داخلية (أحدث 5)</h3>
          <Link href={notesHref} className="text-xs font-medium text-[#1677ff] hover:underline">
            كل الملاحظات
          </Link>
        </div>
        {notesUnavailable ? (
          <p className="text-xs text-amber-800">واجهة الملاحظات غير مفعّلة بعد.</p>
        ) : notes.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد ملاحظات لهذا الكيان.</p>
        ) : (
          <ul className="space-y-3 text-sm">
            {notes.map((n) => (
              <li key={n.id} className="rounded-lg bg-slate-50 px-3 py-2">
                <StaffByline name={n.author_name} prefix="كتب" className="text-xs" />
                <p className="mt-1 text-slate-800">{n.body}</p>
                <p className="mt-1 text-xs text-slate-500" dir="ltr">{n.created_at}</p>
              </li>
            ))}
          </ul>
        )}
        {!notesUnavailable && (
          <EntityInlineNoteForm entityType={entityType} entityId={entityId} onSaved={reloadNotes} />
        )}
      </Card>

      <Card className="p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">سجل النشاط</h3>
          <Link href="/backoffice/audit" className="text-xs font-medium text-[#1677ff] hover:underline">
            كل التدقيق
          </Link>
        </div>
        {activityUnavailable ? (
          <p className="text-xs text-amber-800">سجل النشاط غير متصل بعد.</p>
        ) : activity.length === 0 ? (
          <p className="text-sm text-slate-500">لا أحداث مسجلة لهذا الكيان.</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {activity.map((r) => (
              <li key={r.id} className="rounded-lg border border-slate-100 bg-slate-50/80 px-2 py-2">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <StaffByline name={r.actor_name} prefix="بواسطة" className="text-xs" />
                  <span className="font-mono text-[10px] text-slate-500" dir="ltr">
                    {r.time}
                  </span>
                </div>
                <p className="mt-1 font-medium text-slate-800">{r.action_type}</p>
                <p className="text-slate-600">{r.target}</p>
                <p className="mt-0.5 text-slate-500">{r.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
