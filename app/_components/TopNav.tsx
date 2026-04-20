"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Container from "./Container";
import { buttonClasses } from "./ui/Button";
import { copy } from "../_lib/copy.ar";
import { getPublicApiBaseUrl } from "@/app/_lib/apiBaseUrl";
import { clearTraderTokens } from "@/app/trader/_lib/auth";
import { clearPartnerTokens } from "@/app/partner/(portal)/_lib/http";

type PartnerProfile = {
  display_name?: string;
  status?: string;
  [key: string]: any;
};

async function fetchPartnerProfile(token: string) {
  try {
    const base = getPublicApiBaseUrl();
    const res = await fetch(`${base}/api/v1/partner/me/`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Ignore errors
  }
  return null;
}

export default function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  
  const isTraderRoute = pathname?.startsWith("/trader");
  const isPartnerRoute = pathname?.startsWith("/partner");
  const isTraderAuth =
    pathname === "/trader/login" ||
    pathname === "/trader/register" ||
    pathname === "/trader/otp";
  
  const [traderToken, setTraderToken] = useState<string | null>(null);
  const [partnerToken, setPartnerToken] = useState<string | null>(null);
  const [partnerProfile, setPartnerProfile] = useState<PartnerProfile | null>(null);

  useEffect(() => {
    // Read tokens from localStorage
    const tToken = typeof window !== "undefined" ? localStorage.getItem("trader_access") : null;
    const pToken = typeof window !== "undefined" ? localStorage.getItem("partner_access") : null;
    
    setTraderToken(tToken);
    setPartnerToken(pToken);

    // Fetch partner profile if token exists
    if (pToken) {
      fetchPartnerProfile(pToken).then((profile) => {
        if (profile) setPartnerProfile(profile);
      });
    } else {
      setPartnerProfile(null);
    }
  }, [pathname]);

  function handleTraderLogout() {
    clearTraderTokens();
    setTraderToken(null);
    router.push("/trader/login");
  }

  function handlePartnerLogout() {
    clearPartnerTokens();
    setPartnerToken(null);
    setPartnerProfile(null);
    router.push("/partner/login");
  }

  // Determine logo href
  function getLogoHref(): string {
    if (isPartnerRoute && partnerToken) return "/partner/home";
    if (isTraderRoute && traderToken) return "/trader/home";
    return "/";
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between">
        {/* Right: Brand Logo */}
        <Link href={getLogoHref()} className="flex items-center gap-2">
          <span className="text-sm font-semibold">WisyFinance</span>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#1677ff] text-white text-xs font-bold">
            W
          </span>
        </Link>

        {/* Center: Navigation Links */}
        {isTraderRoute && traderToken ? (
          // Trader logged in - show portal links
          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-600">
            <Link href="/trader/home" className="hover:text-slate-900">
              الرئيسية
            </Link>
            <Link href="/trader/nafath" className="hover:text-slate-900">
              نفاذ
            </Link>
            <Link href="/trader/trading-link" className="hover:text-slate-900">
              ربط المنصة
            </Link>
            <Link href="/trader/funding/requests" className="hover:text-slate-900">
              طلبات التمويل
            </Link>
          </nav>
        ) : isPartnerRoute && partnerToken ? (
          // Partner logged in - show portal links
          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-600">
            <Link href="/partner/home" className="hover:text-slate-900">
              الرئيسية
            </Link>
            <Link href="/partner/settings" className="hover:text-slate-900">
              الإعدادات
            </Link>
          </nav>
        ) : (
          // Guest or logged out - show landing nav (if exists)
          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-600">
            <a href="#features" className="hover:text-slate-900">
              {copy.nav.features}
            </a>
            <a href="#trader-financing" className="hover:text-slate-900">
              {copy.nav.traderFinancing}
            </a>
            <a href="#faq" className="hover:text-slate-900">
              {copy.nav.faq}
            </a>
            <Link href="/contact" className="hover:text-slate-900">
              {copy.nav.contactUs}
            </Link>
          </nav>
        )}

        {/* Left: Actions */}
        {isTraderRoute ? (
          // Trader context
          <div className="flex items-center gap-3">
            {traderToken ? (
              // Trader logged in - show logout
              <button
                onClick={handleTraderLogout}
                className={buttonClasses("secondary")}
              >
                تسجيل الخروج
              </button>
            ) : isTraderAuth ? (
              // Trader on auth pages - show home link only
              <Link href="/" className={buttonClasses("ghost")}>
                الصفحة الرئيسية
              </Link>
            ) : (
              // Trader not logged in - show login/register
              <>
                <Link href="/trader/login" className={buttonClasses("primary")}>
                  دخول متداول
                </Link>
                <Link href="/trader/register" className={buttonClasses("secondary")}>
                  تسجيل متداول
                </Link>
              </>
            )}
          </div>
        ) : isPartnerRoute ? (
          // Partner context
          <div className="flex items-center gap-3">
            {partnerToken ? (
              // Partner logged in - show profile + logout
              <>
                <span className="text-sm text-slate-600 hidden md:inline">
                  {partnerProfile?.display_name || "حساب الشريك"}
                </span>
                <button
                  onClick={handlePartnerLogout}
                  className={buttonClasses("secondary")}
                >
                  تسجيل الخروج
                </button>
              </>
            ) : (
              // Partner not logged in - show login/register
              <>
                <Link href="/partner/login" className={buttonClasses("secondary")}>
                  دخول شريك
                </Link>
                <Link href="/partner/register" className={buttonClasses("primary")}>
                  سجّل كشريك
                </Link>
              </>
            )}
          </div>
        ) : (
          // Guest context - public landing
          <div className="flex items-center gap-3">
            <Link href="/trader/login" className={buttonClasses("secondary")}>
              {copy.nav.traderLogin}
            </Link>
            <Link href="/partner/login" className={buttonClasses("primary")}>
              تسجيل دخول الشريك
            </Link>
          </div>
        )}
      </Container>
    </header>
  );
}
