"use client";

import PartnerPortalGate from "./_components/PartnerPortalGate";

export default function PartnerPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PartnerPortalGate>{children}</PartnerPortalGate>;
}
