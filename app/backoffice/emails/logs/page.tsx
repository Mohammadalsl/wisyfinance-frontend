"use client";

import { useCallback, useEffect, useState } from "react";
import Button from "@/app/_components/ui/Button";
import Card from "@/app/_components/ui/Card";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import {
  listEmailDeliveryLogs,
  type EmailDeliveryLogRow,
} from "../_lib/emailStudioApi";

function getErrorMessage(error: unknown) {
  const data =
    typeof error === "object" && error && "data" in error
      ? (error as { data?: unknown }).data
      : undefined;
  return formatAuthErrorPayload(data, "Failed to load delivery logs.");
}

function statusBadgeClass(status: string) {
  const s = status.toLowerCase();
  if (s.includes("fail") || s.includes("bounce") || s.includes("error"))
    return "bg-red-50 text-red-800 border-red-200";
  if (s.includes("sent") || s.includes("deliver") || s.includes("success"))
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  if (s.includes("pending") || s.includes("queue"))
    return "bg-amber-50 text-amber-900 border-amber-200";
  return "bg-slate-50 text-slate-700 border-slate-200";
}

function formatSentAt(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-GB");
}

export default function EmailDeliveryLogsPage() {
  const [logs, setLogs] = useState<EmailDeliveryLogRow[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const result = await listEmailDeliveryLogs();
      setLogs(result.logs);
      setUnavailable(result.unavailable);
    } catch (e: unknown) {
      setError(getErrorMessage(e));
      setLogs([]);
      setUnavailable(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Delivery logs</h2>
          <p className="text-sm text-slate-600">
            Sent and failed messages, plus open/click tracking when the backend exposes it.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void load()} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </Button>
      </div>

      {unavailable && (
        <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Delivery log API is not available yet. This page will populate automatically when{" "}
          <code className="rounded bg-white/80 px-1 py-0.5 text-xs">
            GET /api/v1/backoffice/emails/delivery-logs/
          </code>{" "}
          is implemented.
        </Card>
      )}

      {error && (
        <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</Card>
      )}

      <Card className="overflow-hidden">
        {loading && !error ? (
          <div className="p-8 text-center text-slate-600">Loading delivery logs…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Template</th>
                  <th className="px-4 py-3 font-medium">Recipient</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Attempts</th>
                  <th className="px-4 py-3 font-medium">Opened</th>
                  <th className="px-4 py-3 font-medium">Clicked</th>
                  <th className="px-4 py-3 font-medium">Sent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      {unavailable
                        ? "No rows yet — connect the delivery logs API to see data here."
                        : "No delivery events in this view."}
                    </td>
                  </tr>
                ) : (
                  logs.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-medium text-slate-900">{row.template}</td>
                      <td className="max-w-[220px] truncate px-4 py-3 font-mono text-xs text-slate-700">
                        {row.recipient}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${statusBadgeClass(row.status)}`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-700">{row.attempts}</td>
                      <td className="px-4 py-3 text-slate-700">{row.opened ? "Yes" : "—"}</td>
                      <td className="px-4 py-3 text-slate-700">{row.clicked ? "Yes" : "—"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {formatSentAt(row.sent_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
