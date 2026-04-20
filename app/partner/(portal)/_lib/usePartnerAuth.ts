"use client";

import { useEffect, useState } from "react";
import { devBypassEnabled } from "@/app/_lib/runtime";
import { mockPartnerProfile, mockIntegration } from "./devMock";

type PartnerProfile = {
  display_name?: string;
  official_email?: string;
  status?: string;
  [key: string]: any;
};

type Integration = {
  api_key_id?: string;
  auth_type?: string;
  is_active?: boolean;
  webhook_url?: string;
  ip_allowlist?: string[];
  created_at?: string;
  rotated_at?: string | null;
  last_used_at?: string | null;
  [key: string]: any;
};

export type PartnerAuthResult = {
  token: string | null;
  devBypass: boolean;
  hasRealToken: boolean;
  partnerMock: PartnerProfile | null;
  integrationMock: Integration | null;
  loading: boolean;
};

export function usePartnerAuth(): PartnerAuthResult {
  const [token, setToken] = useState<string | null>(null);
  const [hasRealToken, setHasRealToken] = useState(false);
  const [loading, setLoading] = useState(true);

  const devBypass = devBypassEnabled;

  useEffect(() => {
    if (typeof window === "undefined") return;

    const storedToken = localStorage.getItem("partner_access");

    if (!storedToken) {
      setToken(null);
      setHasRealToken(false);
      setLoading(false);
      return;
    }

    setToken(storedToken);
    setHasRealToken(true);
    setLoading(false);
  }, []);

  return {
    token,
    devBypass: devBypass || false,
    hasRealToken,
    partnerMock: devBypass && !hasRealToken ? (mockPartnerProfile as PartnerProfile) : null,
    integrationMock: devBypass && !hasRealToken ? (mockIntegration as Integration) : null,
    loading,
  };
}

export { partnerAuthenticatedFetch as authenticatedFetch } from "./http";
