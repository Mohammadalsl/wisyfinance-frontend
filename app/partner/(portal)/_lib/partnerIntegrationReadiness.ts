/**
 * Partner integration checklist — server-driven.
 *
 * Backend SHOULD include on GET /api/v1/partner/integration/:
 *   readiness?: {
 *     is_registered, is_approved, keys_generated, webhook_url_added,
 *     delivery_test_passed, is_ready
 *   }
 * and SHOULD persist delivery_test_passed after a successful send-test-webhook.
 *
 * When a readiness field is omitted, we fall back to deterministic rules from
 * profile + integration so older APIs still render consistently (no localStorage).
 */

export type PartnerIntegrationReadiness = {
  is_registered?: boolean;
  is_approved?: boolean;
  keys_generated?: boolean;
  webhook_url_added?: boolean;
  delivery_test_passed?: boolean;
  is_ready?: boolean;
};

export type PartnerProfileLike = {
  id?: number;
  status?: string;
} | null;

export type PartnerIntegrationLike = {
  api_key_id?: string | null;
  webhook_url?: string | null;
  readiness?: PartnerIntegrationReadiness | null;
  /** Optional top-level flag if backend exposes it without nesting */
  delivery_test_passed?: boolean | null;
} | null;

export type PartnerIntegrationChecklist = {
  registered: boolean;
  approved: boolean;
  keysGenerated: boolean;
  webhookAdded: boolean;
  deliveryTestPassed: boolean;
  /** From backend when present; otherwise derived from steps */
  isReady: boolean;
};

function nonEmpty(s?: string | null) {
  return typeof s === "string" && s.trim() !== "";
}

/**
 * Single place to compute checklist UI state. Never use localStorage for steps.
 *
 * Steps use OR-merge: a step is complete if either the live payload proves it
 * (e.g. api_key_id present) OR readiness explicitly says true. Explicit
 * `readiness.*: false` must NOT override proof from api_key_id / webhook_url /
 * profile.status — some backends send stale/wrong readiness after PATCH /me.
 */
export function getPartnerIntegrationChecklist(
  profile: PartnerProfileLike,
  integration: PartnerIntegrationLike
): PartnerIntegrationChecklist {
  const r = integration?.readiness;

  const derivedRegistered = !!profile;
  const derivedApproved = profile?.status === "APPROVED";
  const derivedKeys = nonEmpty(integration?.api_key_id ?? undefined);
  const derivedWebhook = nonEmpty(integration?.webhook_url ?? undefined);
  const derivedDelivery = integration?.delivery_test_passed === true;

  const registered = derivedRegistered || r?.is_registered === true;
  const approved = derivedApproved || r?.is_approved === true;
  const keysGenerated = derivedKeys || r?.keys_generated === true;
  const webhookAdded = derivedWebhook || r?.webhook_url_added === true;
  const deliveryTestPassed = derivedDelivery || r?.delivery_test_passed === true;

  const isReady =
    registered &&
    approved &&
    keysGenerated &&
    webhookAdded &&
    deliveryTestPassed;

  return {
    registered,
    approved,
    keysGenerated,
    webhookAdded,
    deliveryTestPassed,
    isReady,
  };
}
