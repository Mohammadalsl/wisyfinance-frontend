import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Local fallback only — shape aligned with GET /api/v1/market-stats/ */
export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse("Not Found", { status: 404 });
  }
  return NextResponse.json({
    market: "TADAWUL",
    trades_count_24h: 0,
    volume_sar_24h: "0.00",
    source_name: "LOCAL",
    source_url: "",
  });
}
