/**
 * Single source of mock data for Partner Portal when dev bypass is enabled
 * (`devBypassEnabled` in app/_lib/runtime.ts: development + NEXT_PUBLIC_DEV_BYPASS_AUTH=true).
 * Used when no real partner token exists so pages render fully with mock data.
 */

export type MockPartnerProfile = {
  display_name: string;
  official_email: string;
  status: string;
  name?: string;
  contact_phone?: string;
  country?: string;
  primary_color_hex?: string;
  terms_url?: string;
  iban?: string;
  created_at?: string;
  [key: string]: unknown;
};

export type MockIntegration = {
  auth_type: string;
  is_active: boolean;
  api_key_id: string;
  webhook_url: string;
  ip_allowlist: string[];
  created_at: string;
  rotated_at: string | null;
  last_used_at: string | null;
  [key: string]: unknown;
};

export const mockPartnerProfile: MockPartnerProfile = {
  display_name: "Rose Markets",
  official_email: "ops@rose.example",
  status: "PENDING",
  name: "Rose Markets Platform",
  contact_phone: "966500000000",
  country: "SA",
  primary_color_hex: "#111827",
  terms_url: "",
  iban: "SA0380000000608010167519",
  created_at: new Date().toISOString(),
};

export const mockIntegration: MockIntegration = {
  auth_type: "api_key",
  is_active: false,
  api_key_id: "pk_sandbox_xxxx",
  webhook_url: "",
  ip_allowlist: [],
  created_at: new Date().toISOString(),
  rotated_at: null,
  last_used_at: null,
};
