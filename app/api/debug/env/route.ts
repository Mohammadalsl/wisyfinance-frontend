import { NextResponse } from "next/server";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse("Not Found", { status: 404 });
  }
  return NextResponse.json({
    node_env: process.env.NODE_ENV,
    dev_bypass: process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH,
  });
}
