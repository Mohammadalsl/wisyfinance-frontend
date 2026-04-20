import { NextResponse } from "next/server";
import { devLogEnabled } from "@/app/_lib/runtime";

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development" || !devLogEnabled) {
    return new NextResponse("Not Found", { status: 404 });
  }

  try {
    const body = await req.json();
    const tag = typeof body?.tag === "string" ? body.tag : "LOG";
    const message = typeof body?.message === "string" ? body.message : "";
    const data = body?.data;

    console.log(`[DEVLOG][${tag}] ${message}`);
    if (data !== undefined && data !== null) {
      console.log(JSON.stringify(data, null, 2));
    }
  } catch {
    console.log("[DEVLOG][error] invalid JSON body");
  }

  return new NextResponse(null, { status: 204 });
}
