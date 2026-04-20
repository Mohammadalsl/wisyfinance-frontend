"use client";

import { useCallback, useEffect, useState } from "react";
import Input from "@/app/_components/ui/Input";
import { cn } from "@/app/_components/ui/cn";
import {
  searchRecipients,
  type RecipientSearchHit,
  type RecipientType,
} from "../_lib/communicationsApi";

type Props = {
  recipientType: RecipientType;
  selected: RecipientSearchHit[];
  onChange: (hits: RecipientSearchHit[]) => void;
  multi: boolean;
  disabled?: boolean;
};

export default function RecipientPicker({
  recipientType,
  selected,
  onChange,
  multi,
  disabled,
}: Props) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<RecipientSearchHit[]>([]);
  const [loading, setLoading] = useState(false);

  const runSearch = useCallback(async () => {
    if (!q.trim() || disabled) {
      setHits([]);
      return;
    }
    setLoading(true);
    try {
      const rows = await searchRecipients(recipientType, q);
      setHits(rows);
    } catch {
      setHits([]);
    } finally {
      setLoading(false);
    }
  }, [q, recipientType, disabled]);

  useEffect(() => {
    const t = window.setTimeout(() => void runSearch(), 320);
    return () => window.clearTimeout(t);
  }, [runSearch]);

  function addHit(hit: RecipientSearchHit) {
    if (multi) {
      if (!selected.find((s) => s.id === hit.id)) onChange([...selected, hit]);
    } else {
      onChange([hit]);
    }
    setQ("");
    setHits([]);
  }

  function removeHit(id: string) {
    onChange(selected.filter((s) => s.id !== id));
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-800">البحث عن مستلم (اسم، بريد، أو المعرّف)</label>
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="ابدأ الكتابة للبحث…"
        disabled={disabled}
        className="font-mono text-sm"
      />
      {loading && <p className="text-xs text-slate-500">جاري البحث…</p>}
      {hits.length > 0 && (
        <ul
          className="max-h-48 overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm"
          role="listbox"
        >
          {hits.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => addHit(h)}
                className="flex w-full flex-col gap-0.5 px-3 py-2 text-start text-sm hover:bg-slate-50"
              >
                <span className="font-medium text-slate-900">{h.name}</span>
                <span className="font-mono text-xs text-slate-500">
                  {h.id}
                  {h.email ? ` · ${h.email}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {selected.map((s) => (
            <span
              key={s.id}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs"
              )}
            >
              <span className="font-medium">{s.name}</span>
              <span className="font-mono text-slate-500">{s.id}</span>
              <button
                type="button"
                onClick={() => removeHit(s.id)}
                className="ms-1 text-slate-400 hover:text-red-600"
                aria-label="إزالة"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
