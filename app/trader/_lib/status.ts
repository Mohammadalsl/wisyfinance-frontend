export function mapFundingStatus(status?: string): string {
  if (status === "SUBMITTED") return "تم استلام الطلب";
  if (status === "APPROVED") return "تمت الموافقة";
  if (status === "DISBURSED") return "تم الإيداع في المنصة";
  if (status === "REJECTED") return "مرفوض";
  return status || "—";
}

export function mapTradingLinkStatus(status?: string): string {
  const u = String(status ?? "").toUpperCase().trim();
  if (u === "CONNECTED") return "مربوط";
  if (u === "DISCONNECTED") return "غير مربوط";
  return status?.trim() || "—";
}
