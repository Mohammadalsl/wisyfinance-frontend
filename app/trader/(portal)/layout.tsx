"use client";

import TraderPortalGate from "./_components/TraderPortalGate";

export default function TraderPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TraderPortalGate>{children}</TraderPortalGate>;
}
