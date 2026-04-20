"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { formatInt } from "@/app/_lib/format";
import { useTraderPortalSession } from "../_lib/TraderPortalContext";
import { traderDisplayFirstName, type TraderMeProfile } from "@/app/trader/_lib/traderProfileUi";

const mockProfile = {
  first_name: "مشعل",
  last_name: "العمري",
  name: "مشعل العمري",
};

export default function TraderTopBar() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);
  const [userName, setUserName] = useState<string>("مشعل");
  const [isDevMode, setIsDevMode] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const navLinks = [
    { href: "/trader/home", label: "الرئيسية" },
    { href: "/trader/funding", label: "التمويل" },
    { href: "/trader/payments", label: "الدفعات" },
    { href: "/trader/platforms", label: "المنصات" },
    { href: "/trader/contact-us", label: "تواصل معنا" },
    { href: "/trader/settings", label: "الإعدادات" },
  ];

  useEffect(() => {
    if (!hasRealToken) {
      setIsDevMode(true);
      setUnreadCount(2);
      setUserName(traderDisplayFirstName(mockProfile, "مشعل"));
      return;
    }
    const t = getTraderToken();
    if (!t) return;
    setIsDevMode(false);
    loadData(t);
  }, [hasRealToken]);

  // Close user menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function loadData(t: string) {
    try {
      const [profileData, unreadCountData] = await Promise.all([
        authenticatedFetch("/api/v1/trader/me/", t).catch(() => null),
        authenticatedFetch("/api/v1/trader/notifications/unread-count/", t).catch(() => ({ unread: 0 })),
      ]);
      if (profileData) {
        setUserName(traderDisplayFirstName(profileData as TraderMeProfile, "مستخدم"));
      }
      const unread =
        typeof unreadCountData === "number"
          ? unreadCountData
          : Number((unreadCountData as { unread?: number })?.unread ?? 0);
      setUnreadCount(Number.isFinite(unread) ? Math.max(0, unread) : 0);
    } catch {
      setUnreadCount(0);
    }
  }

  function handleLogout() {
    clearTraderTokens();
    router.push("/trader/login");
  }

  const getActivePath = () => {
    if (pathname === "/trader/home") return "/trader/home";
    if (pathname?.startsWith("/trader/funding")) return "/trader/funding";
    if (pathname?.startsWith("/trader/installments") || pathname?.startsWith("/trader/payments")) return "/trader/payments";
    if (pathname?.startsWith("/trader/platforms") || pathname?.startsWith("/trader/trading-link")) return "/trader/platforms";
    if (pathname?.startsWith("/trader/contact-us")) return "/trader/contact-us";
    if (pathname?.startsWith("/trader/settings")) return "/trader/settings";
    return null;
  };

  // Show CTA button on relevant pages (home, funding, dashboard)
  const showCTA = pathname === "/trader/home" || pathname?.startsWith("/trader/funding") || pathname === "/trader/dashboard";

  const activePath = getActivePath();
  const userInitial = userName.charAt(0);

  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-40">
      <Container>
        <div className="flex items-center justify-between h-14 md:h-[56px]">
          {/* Right: Logo */}
          <Link
            href="/trader/home"
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <span className="inline-flex h-8 w-8 md:h-9 md:w-9 items-center justify-center rounded-lg bg-[#1677ff] text-white font-bold text-sm">
              Z
            </span>
          </Link>

          {/* Center: Navigation (Desktop only) */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = activePath === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                    isActive
                      ? "text-[#1677ff]"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span className="absolute bottom-0 right-0 left-0 h-0.5 bg-[#1677ff]"></span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Left: Actions */}
          <div className="flex items-center gap-2">
            {/* CTA Button - Only on relevant pages */}
            {showCTA && (
              <Link
                href="/trader/funding/new"
                className="hidden md:flex items-center px-4 py-2 bg-[#1677ff] !text-white text-sm font-medium rounded-lg hover:bg-[#0958d9] transition-colors"
              >
                طلب تمويل
              </Link>
            )}

            {/* Notifications Icon - Only show if unreadCount > 0 */}
            {unreadCount > 0 ? (
              <Link
                href="/trader/notifications"
                className="relative w-9 h-9 rounded-lg hover:bg-slate-100 flex items-center justify-center transition-colors"
                aria-label="التنبيهات"
              >
                <svg
                  className="w-5 h-5 text-slate-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                <span className="absolute top-1 right-1 w-4 h-4 bg-[#1677ff] text-white text-[10px] font-bold rounded-full flex items-center justify-center font-mono tabular-nums ltr">
                  {formatInt(unreadCount > 99 ? 99 : unreadCount)}
                </span>
              </Link>
            ) : null}

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#1677ff] text-white flex items-center justify-center text-sm font-bold">
                  {userInitial}
                </div>
                <span className="text-sm font-medium text-slate-700 hidden md:inline">
                  {userName}
                </span>
                <svg
                  className={`w-4 h-4 text-slate-500 transition-transform ${userMenuOpen ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {userMenuOpen && (
                <div className="absolute left-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white shadow-lg z-20">
                  <Link
                    href="/trader/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 text-right"
                  >
                    الإعدادات
                  </Link>
                  <Link
                    href="/trader/contact-us"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 text-right"
                  >
                    تواصل معنا
                  </Link>
                  <div className="border-t border-slate-200"></div>
                  <button
                    onClick={() => {
                      handleLogout();
                      setUserMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 text-right rounded-b-xl"
                  >
                    تسجيل الخروج
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </Container>
    </header>
  );
}
