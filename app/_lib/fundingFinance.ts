/**
 * WisyFinance financing math: one-time admin/service fee is ADDED on top of the requested principal
 * (never deducted from it). Not recurring, not interest.
 * service_fee_amount = principal * (service_fee_pct / 100)
 * total_payable = principal + service_fee_amount
 * installment_amount = total_payable / installments_count
 *
 * APIs should return the same semantics: `amount` = principal financed; fee fields separate.
 */

export const FUNDING_INSTALLMENTS_COUNT_MIN = 1;
export const FUNDING_INSTALLMENTS_COUNT_MAX = 12;

export function fundingInstallmentsCountOptions(): number[] {
  const len = FUNDING_INSTALLMENTS_COUNT_MAX - FUNDING_INSTALLMENTS_COUNT_MIN + 1;
  return Array.from({ length: len }, (_, i) => i + FUNDING_INSTALLMENTS_COUNT_MIN);
}

export type FundingInstallmentPreview = {
  principalAmount: number;
  oneTimeFeeAmount: number;
  totalPayable: number;
  installmentAmount: number;
  serviceFeePct: number;
  installmentsCount: number;
};

export function computeFundingInstallmentBreakdown(
  principal: number,
  serviceFeePct: number,
  installmentsCount: number
): FundingInstallmentPreview | null {
  if (!Number.isFinite(principal) || principal < 0) return null;
  if (!Number.isFinite(installmentsCount) || installmentsCount < 1) return null;
  const pct = Number.isFinite(serviceFeePct) ? serviceFeePct : 0;
  const n = Math.max(1, Math.floor(installmentsCount));
  const oneTimeFee = principal * (pct / 100);
  const totalPayable = principal + oneTimeFee;
  const installmentAmount = totalPayable / n;
  return {
    principalAmount: principal,
    oneTimeFeeAmount: oneTimeFee,
    totalPayable,
    installmentAmount,
    serviceFeePct: pct,
    installmentsCount: n,
  };
}
