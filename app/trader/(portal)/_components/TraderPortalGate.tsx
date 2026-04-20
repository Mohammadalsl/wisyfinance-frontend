"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { devBypassEnabled, devToolsUiEnabled } from "@/app/_lib/runtime";
import { getTraderToken } from "@/app/trader/_lib/auth";
import { TraderPortalProvider } from "../_lib/TraderPortalContext";
import TraderTopBar from "./TraderTopBar";
import MobileBottomNav from "./MobileBottomNav";

export default function TraderPortalGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [hasRealToken, setHasRealToken] = useState(false);

  useEffect(() => {
    const token = getTraderToken();
    if (token || devBypassEnabled) {
      setHasRealToken(!!token);
      setAllowed(true);
      return;
    }
    router.replace("/trader/login");
  }, [router]);

  if (!allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7FAFF]">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <TraderPortalProvider hasRealToken={hasRealToken}>
      <div className="min-h-screen bg-[#F7FAFF]">
        {devToolsUiEnabled && devBypassEnabled && !hasRealToken ? (
          <div
            className="bg-amber-500 text-white text-center py-3 px-4 text-base font-bold border-b border-amber-600"
            role="status"
          >
            🚧 وضع تطوير — معاينة البوابة بدون تسجيل دخول. لا تستخدم في الإنتاج.
          </div>
        ) : null}
        <TraderTopBar />
        <main className="pb-16 md:pb-0">{children}</main>
        <MobileBottomNav />
      </div>
    </TraderPortalProvider>
  );
}
