"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Button from "@/app/_components/ui/Button";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { formatInt } from "@/app/_lib/format";
import { useTraderPortalSession } from "../_lib/TraderPortalContext";
import {
  isTradingLinkStatusConnected,
  normalizeTraderTradingLinkList,
} from "@/app/trader/_lib/tradingLinkUi";
import {
  traderDisplayFirstName,
  traderDisplayFullName,
  type TraderMeProfile,
} from "@/app/trader/_lib/traderProfileUi";

type TraderProfile = TraderMeProfile;

type TradingLink = {
  platform_id?: string;
  status?: string;
  [key: string]: any;
};

type Notification = {
  id: string;
  read?: boolean;
  [key: string]: any;
};

const mockNotifications: Notification[] = [
  { id: "n1", read: false },
  { id: "n2", read: true },
  { id: "n3", read: false },
];

const mockProfile: TraderProfile = {
  first_name: "مشعل",
  last_name: "العمري",
  name: "مشعل العمري",
  nafath_verified: false,
  name_verified_by_nafath: false,
};

export default function TraderTopNav() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const pathname = usePathname();
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [tradingLinks, setTradingLinks] = useState<TradingLink[]>([]);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [isDevMode, setIsDevMode] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const navLinks = [
    { href: "/trader/home", label: "الصفحة الرئيسة" },
    { href: "/trader/funding", label: "التمويل" },
    { href: "/trader/installments", label: "الدفعات" },
    { href: "/trader/platforms", label: "المنصات" },
    { href: "/trader/contact-us", label: "تواصل معنا" },
    { href: "/trader/settings", label: "الإعدادات" },
  ];

  useEffect(() => {
    if (!hasRealToken) {
      setIsDevMode(true);
      setProfile(mockProfile);
      setTradingLinks([]);
      setNotifications(mockNotifications);
      return;
    }
    const t = getTraderToken();
    if (!t) return;
    setIsDevMode(false);
    loadData(t);
  }, [hasRealToken]);

  async function loadData(t: string) {
    try {
      const [profileData, linksData, notificationsData] = await Promise.all([
        authenticatedFetch("/api/v1/trader/me/", t).catch(() => null),
        authenticatedFetch("/api/v1/trader/trading-link/", t).catch(() => []),
        authenticatedFetch("/api/v1/trader/notifications/", t).catch(() => []),
      ]);
      if (profileData) setProfile(profileData);
      setTradingLinks(normalizeTraderTradingLinkList(linksData) as TradingLink[]);
      setNotifications(Array.isArray(notificationsData) ? notificationsData : []);
    } catch {
      // Ignore errors
    }
  }

  function handleLogout() {
    clearTraderTokens();
    router.push("/trader/login");
  }

  const nafathVerified = profile?.nafath_verified === true;
  const hasConnectedLink = tradingLinks.some((link) => isTradingLinkStatusConnected(link.status));
  const firstName = traderDisplayFirstName(profile, "مشعل");
  const fullFromApi = traderDisplayFullName(profile);
  const displayName = fullFromApi !== "—" ? fullFromApi : firstName;
  const unreadCount = notifications.filter((n) => !n.read).length;

  // Get active tab from pathname
  const getActiveTab = () => {
    if (pathname === "/trader/home") return "/trader/home";
    if (pathname?.startsWith("/trader/funding")) return "/trader/funding";
    if (pathname?.startsWith("/trader/installments") || pathname?.startsWith("/trader/payments")) return "/trader/installments";
    if (pathname?.startsWith("/trader/platforms") || pathname?.startsWith("/trader/trading-link")) return "/trader/platforms";
    if (pathname?.startsWith("/trader/contact-us")) return "/trader/contact-us";
    if (pathname?.startsWith("/trader/settings")) return "/trader/settings";
    return null;
  };

  const activeTab = getActiveTab();

  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-40">
      <Container>
        <div className="flex items-center justify-between h-16">
          {/* Right: Logo + Label */}
          <div className="flex items-center gap-4">
            <Link
              href="/trader/home"
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#1677ff] text-white text-xs font-bold">
                W
              </span>
              <span className="text-sm font-semibold">WisyFinance</span>
            </Link>
            <span className="text-xs text-slate-500 hidden md:inline">لوحة المتداول</span>
          </div>

          {/* Center: Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = activeTab === link.href;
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
          <div className="flex items-center gap-3">
            {/* Status Chips */}
            <div className="hidden md:flex items-center gap-2">
              <Link
                href="/trader/settings?tab=security"
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium border ${
                  nafathVerified
                    ? "bg-green-50 text-green-700 border-green-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                {nafathVerified ? "✓ موثق" : "غير موثق"}
              </Link>
              <Link
                href="/trader/platforms"
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium border ${
                  hasConnectedLink
                    ? "bg-green-50 text-green-700 border-green-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                {hasConnectedLink ? "✓ متصل" : "غير متصل"}
              </Link>
            </div>

            {/* Primary CTA */}
            <Link href="/trader/funding">
              <Button variant="primary" className="text-sm hidden md:inline-flex">
                طلب تمويل
              </Button>
            </Link>
            <Link href="/trader/funding" className="md:hidden">
              <Button variant="primary" className="text-sm">
                طلب
              </Button>
            </Link>

            {/* Notification Icon - Only show if unread notifications exist */}
            {unreadCount > 0 && (
              <button
                onClick={() => router.push("/trader/notifications")}
                className="relative w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors"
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
                    d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
                  />
                </svg>
                <span className="absolute top-0 right-0 w-5 h-5 bg-[#1677ff] text-white text-xs font-bold rounded-full flex items-center justify-center font-mono tabular-nums ltr">
                  {formatInt(unreadCount > 99 ? 99 : unreadCount)}
                </span>
              </button>
            )}

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#1677ff] text-white flex items-center justify-center text-xs font-bold">
                  {firstName[0]}
                </div>
                <span className="text-sm font-medium text-slate-700 hidden md:inline">
                  {displayName}
                </span>
                <svg
                  className={`w-4 h-4 text-slate-500 transition-transform ${
                    profileDropdownOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {profileDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setProfileDropdownOpen(false)}
                  ></div>
                  <div className="absolute left-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white shadow-lg z-20">
                    <Link
                      href="/trader/settings"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 text-right"
                    >
                      الإعدادات
                    </Link>
                    <div className="border-t border-slate-200"></div>
                    <button
                      onClick={() => {
                        handleLogout();
                        setProfileDropdownOpen(false);
                      }}
                      className="w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 text-right rounded-b-xl"
                    >
                      تسجيل الخروج
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </Container>
    </header>
  );
}
