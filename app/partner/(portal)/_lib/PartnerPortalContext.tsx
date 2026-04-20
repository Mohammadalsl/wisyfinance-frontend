"use client";

import { createContext, useContext } from "react";

export type PartnerPortalSession = {
  hasRealToken: boolean;
};

const PartnerPortalContext = createContext<PartnerPortalSession | null>(null);

export function PartnerPortalProvider({
  hasRealToken,
  children,
}: {
  hasRealToken: boolean;
  children: React.ReactNode;
}) {
  return (
    <PartnerPortalContext.Provider value={{ hasRealToken }}>
      {children}
    </PartnerPortalContext.Provider>
  );
}

export function usePartnerPortalSession(): PartnerPortalSession {
  const ctx = useContext(PartnerPortalContext);
  if (!ctx) {
    throw new Error("usePartnerPortalSession must be used under PartnerPortalProvider");
  }
  return ctx;
}
