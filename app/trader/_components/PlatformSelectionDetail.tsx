"use client";

import type { ApprovedPlatform } from "@/app/trader/_lib/approvedPlatformUi";
import { businessTypeLabel, platformDisplayTitle } from "@/app/trader/_lib/approvedPlatformUi";

/**
 * Shown when the user picks a platform (e.g. preferred_platform_id select).
 * Does not submit anything — display only.
 */
export default function PlatformSelectionDetail({
  platform,
}: {
  platform: ApprovedPlatform | null | undefined;
}) {
  if (!platform) return null;

  const title = platformDisplayTitle(platform);
  const typeLine = businessTypeLabel(platform.business_type);
  const desc = platform.platform_description?.trim();

  return (
    <div
      className="mt-3 rounded-xl border border-slate-200 bg-slate-50/90 p-4 text-right"
      role="region"
      aria-label="تفاصيل المنصة المختارة"
    >
      <div className="text-lg font-bold text-slate-900">{title}</div>
      <div className="text-sm font-medium text-slate-600 mt-1">{typeLine}</div>
      {desc ? (
        <p className="text-sm text-slate-700 mt-3 pt-3 border-t border-slate-200 leading-relaxed">
          {desc}
        </p>
      ) : null}
    </div>
  );
}
