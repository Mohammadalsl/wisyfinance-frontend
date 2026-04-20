"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { devBypassEnabled } from "@/app/_lib/runtime";
import { PartnerPortalProvider } from "../_lib/PartnerPortalContext";
import PartnerShell from "./PartnerShell";

export default function PartnerPortalGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [hasRealToken, setHasRealToken] = useState(false);

  useEffect(() => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("partner_access")
        : null;
    if (token || devBypassEnabled) {
      setHasRealToken(!!token);
      setAllowed(true);
      return;
    }
    router.replace("/partner/login");
  }, [router]);

  if (!allowed) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <PartnerPortalProvider hasRealToken={hasRealToken}>
      <PartnerShell>{children}</PartnerShell>
    </PartnerPortalProvider>
  );
}
