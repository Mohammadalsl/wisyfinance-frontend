/**
 * App Store / TestFlight URL for the WisyFinance iOS app.
 * Set NEXT_PUBLIC_IOS_APP_URL in production builds; hero CTA is hidden when unset.
 */
export const IOS_APP_URL = process.env.NEXT_PUBLIC_IOS_APP_URL?.trim() ?? "";

export function isIosAppLinkConfigured(): boolean {
  const u = IOS_APP_URL;
  return u.length > 0 && /^https?:\/\//i.test(u);
}
