"use client";

import { useState } from "react";
import Button from "@/app/_components/ui/Button";
import Input from "@/app/_components/ui/Input";
import {
  getStaffDisplayName,
  getStaffId,
  setStaffIdentity,
} from "@/app/backoffice/_lib/staffIdentity";

export default function StaffIdentityBanner() {
  const [name, setName] = useState(() =>
    typeof window === "undefined" ? "" : getStaffDisplayName()
  );
  const [id, setId] = useState(() => (typeof window === "undefined" ? "" : getStaffId()));
  const [editing, setEditing] = useState(false);

  function save() {
    setStaffIdentity(name, id || undefined);
    setEditing(false);
  }

  if (!editing && name.trim()) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
        <p className="text-slate-700">
          تعمل باسم: <strong className="text-slate-900">{name.trim()}</strong>
          {(id || getStaffId()) ? (
            <span className="ms-2 font-mono text-xs text-slate-500">{id || getStaffId()}</span>
          ) : null}
        </p>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-[#1677ff] hover:underline"
        >
          تعديل
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-[#1677ff]/25 bg-[#1677ff]/5 px-4 py-3">
      <p className="text-sm font-medium text-slate-800">هوية الموظف للسجلات والتعليقات</p>
      <p className="text-xs text-slate-600">
        سيظهر اسمك في «أرسل بواسطة»، الملاحظات الداخلية، وسجل النشاط. يُفضّل مطابقة حساب تسجيل الدخول لديك.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="mb-1 block text-xs text-slate-600">الاسم الظاهر</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: محمد أحمد" />
        </div>
        <div className="sm:w-48">
          <label className="mb-1 block text-xs text-slate-600">معرّف الموظف (اختياري)</label>
          <Input value={id} onChange={(e) => setId(e.target.value)} placeholder="STF-1024" className="font-mono text-xs" />
        </div>
        <Button type="button" onClick={save} disabled={!name.trim()}>
          حفظ
        </Button>
      </div>
    </div>
  );
}
