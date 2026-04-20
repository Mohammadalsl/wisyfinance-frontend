/**
 * Normalizes GET /api/v1/trader/installments/ (and similar) for payment schedule UIs.
 */

export type TraderPaymentScheduleRow = {
  date: string;
  amount: number;
  status: "paid" | "due" | "upcoming";
  remaining: number;
};

function mapInstallmentStatus(s?: string): TraderPaymentScheduleRow["status"] {
  const u = String(s || "").toUpperCase();
  if (u === "PAID" || u === "SETTLED" || u === "COMPLETED") return "paid";
  if (u === "DUE" || u === "OVERDUE" || u === "PENDING_PAYMENT") return "due";
  return "upcoming";
}

function numFromRow(row: Record<string, unknown>, keys: string[]): number {
  for (const k of keys) {
    const v = row[k];
    if (v == null) continue;
    const n = typeof v === "string" ? parseFloat(v) : Number(v);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

/** Maps API installment rows → schedule rows for dashboard/payments widgets. */
export function normalizeInstallmentsToSchedule(data: unknown): TraderPaymentScheduleRow[] {
  if (!Array.isArray(data)) return [];
  return data.map((row: Record<string, unknown>) => {
    const due = String(row.due_date ?? row.due_at ?? "");
    const d = due ? new Date(due) : null;
    const dateStr =
      d && !isNaN(d.getTime())
        ? new Intl.DateTimeFormat("ar-SA", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(d)
        : due || "";
    const amt = numFromRow(row, ["amount", "amount_due"]);
    const remaining = numFromRow(row, [
      "remaining_balance",
      "remaining",
      "balance_remaining",
      "outstanding",
    ]);
    return {
      date: dateStr,
      amount: amt,
      status: mapInstallmentStatus(row.status != null ? String(row.status) : undefined),
      remaining,
    };
  });
}
