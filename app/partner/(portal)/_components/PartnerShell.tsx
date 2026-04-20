"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PartnerTopBar from "./PartnerTopBar";
import PartnerSidebar from "./PartnerSidebar";
import { usePartnerAuth, authenticatedFetch } from "../_lib/usePartnerAuth";
import { clearPartnerTokens, loadPartnerIntegration } from "../_lib/http";
import { usePartnerPortalSession } from "../_lib/PartnerPortalContext";
import { devBypassEnabled, devToolsUiEnabled } from "@/app/_lib/runtime";

type PartnerProfile = {
  display_name?: string;
  status?: string;
  [key: string]: any;
};

type Integration = {
  api_key_id?: string;
  webhook_url?: string;
  [key: string]: any;
};

async function fetchPartnerProfile(token: string): Promise<PartnerProfile | null> {
  try {
    return await authenticatedFetch("/api/v1/partner/me/", token);
  } catch {
    return null;
  }
}

type PartnerShellProps = {
  children: React.ReactNode;
};

export default function PartnerShell({ children }: PartnerShellProps) {
  const router = useRouter();
  const { hasRealToken: gateHasRealToken } = usePartnerPortalSession();
  const { token, devBypass, hasRealToken, partnerMock, integrationMock } = usePartnerAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [integration, setIntegration] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      if (devBypass && partnerMock && integrationMock) {
        setProfile(partnerMock);
        setIntegration(integrationMock);
        setLoading(false);
      } else {
        setLoading(false);
        router.replace("/partner/login");
      }
      return;
    }

    // Fetch real data
    setLoading(true);
    Promise.all([
      fetchPartnerProfile(token),
      loadPartnerIntegration(token),
    ]).then(([profileData, integRes]) => {
      setProfile(profileData);
      if (integRes.ok) {
        setIntegration(integRes.integration as Integration | null);
      }
      setLoading(false);
    }).catch((err) => {
      if (err?.status === 401) {
        clearPartnerTokens();
        router.push("/partner/login");
      } else {
        setLoading(false);
      }
    });
  }, [token, devBypass, partnerMock, integrationMock, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen min-h-0 w-full overflow-hidden bg-slate-50">
      {/* Sidebar: first in DOM → inline-start in RTL (right rail) */}
      <PartnerSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        displayName={profile?.display_name}
        status={profile?.status}
        integration={integration || undefined}
        hasRealToken={hasRealToken}
      />

      {/* Main column: min-w-0 lets flex shrink so content cannot slide under the sidebar */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <PartnerTopBar
          displayName={profile?.display_name}
          status={profile?.status}
          hasRealToken={hasRealToken}
          onMenuClick={() => setSidebarOpen(true)}
        />

        {devToolsUiEnabled && devBypassEnabled && !gateHasRealToken ? (
          <div
            className="shrink-0 bg-amber-500 text-white text-center py-3 px-4 text-base font-bold border-b border-amber-600"
            role="status"
          >
            🚧 وضع تطوير — معاينة البوابة بدون تسجيل دخول. لا تستخدم في الإنتاج.
          </div>
        ) : null}

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-auto">
          <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
