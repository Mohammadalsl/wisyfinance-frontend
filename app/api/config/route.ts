import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse("Not Found", { status: 404 });
  }
  return NextResponse.json({
    currency: "SAR",
    trader: {
      min_amount: "500.00",
      service_fee_percent: "2.00",
    },
    partner: {
      platform_fee_percent: "2.50",
    },
  });
}
