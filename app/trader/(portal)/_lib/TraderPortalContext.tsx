"use client";

import { createContext, useContext } from "react";

export type TraderPortalSession = {
  /** True when a real trader_access token is present (not dev-bypass preview). */
  hasRealToken: boolean;
};

const TraderPortalContext = createContext<TraderPortalSession | null>(null);

export function TraderPortalProvider({
  hasRealToken,
  children,
}: {
  hasRealToken: boolean;
  children: React.ReactNode;
}) {
  return (
    <TraderPortalContext.Provider value={{ hasRealToken }}>
      {children}
    </TraderPortalContext.Provider>
  );
}

export function useTraderPortalSession(): TraderPortalSession {
  const ctx = useContext(TraderPortalContext);
  if (!ctx) {
    throw new Error("useTraderPortalSession must be used under TraderPortalProvider");
  }
  return ctx;
}
