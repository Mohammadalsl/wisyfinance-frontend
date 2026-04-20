import { NextResponse } from "next/server";
import { getServerBackendBaseUrl } from "@/app/_lib/apiBaseUrl";

export const dynamic = "force-dynamic";

function backendBase(): string {
  return getServerBackendBaseUrl();
}

/**
 * Same-origin BFF for GET /api/v1/platforms/approved/
 * — avoids browser CORS to Django and forwards optional trader Bearer token.
 */
export async function GET(request: Request) {
  const url = `${backendBase()}/api/v1/platforms/approved/`;
  const incomingAuth = request.headers.get("authorization");
  const headers: HeadersInit = {
    Accept: "application/json",
  };
  if (incomingAuth?.trim().startsWith("Bearer ")) {
    headers.Authorization = incomingAuth.trim();
  }

  try {
    const res = await fetch(url, { method: "GET", headers, cache: "no-store" });
    const text = await res.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = { detail: text };
      }
    }
    if (!res.ok) {
      return NextResponse.json(body ?? { detail: res.statusText }, { status: res.status });
    }
    return NextResponse.json(body ?? []);
  } catch {
    return NextResponse.json({ detail: "Upstream unreachable" }, { status: 502 });
  }
}
