"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Badge from "@/app/_components/ui/Badge";
import { buttonClasses } from "@/app/_components/ui/Button";
import { clearPartnerTokens } from "@/app/partner/(portal)/_lib/http";

type PartnerTopBarProps = {
  displayName?: string;
  status?: string;
  hasRealToken?: boolean;
  onMenuClick?: () => void;
};

function getStatusBadge(status?: string) {
  if (status === "PENDING") return "بانتظار الموافقة";
  if (status === "APPROVED") return "مفعل";
  return status || "—";
}

export default function PartnerTopBar({
  displayName,
  status,
  hasRealToken = false,
  onMenuClick,
}: PartnerTopBarProps) {
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  function handleLogout() {
    clearPartnerTokens();
    router.push("/partner/login");
  }

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-slate-200 bg-white">
      <div className="flex h-16 min-w-0 items-center justify-between px-4 md:px-6">
        {/* Right: WisyFinance logo */}
        <Link href="/partner/home" className="flex items-center gap-2">
          <span className="text-sm font-semibold">WisyFinance</span>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#1677ff] text-white text-xs font-bold">
            W
          </span>
        </Link>

        {/* Left: Partner Account Dropdown + Mobile Menu */}
        <div className="flex items-center gap-3">
          {/* Mobile Hamburger */}
          <button
            onClick={onMenuClick}
            className="md:hidden p-2 rounded-lg hover:bg-slate-100"
            aria-label="Open menu"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

          {/* Desktop: Partner Account Dropdown */}
          <div className="hidden md:flex items-center gap-3 relative">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-600">
                {displayName || "حساب الشريك"}
              </span>
              {status && (
                <Badge>{getStatusBadge(status)}</Badge>
              )}
            </div>
            {hasRealToken && (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="p-2 rounded-lg hover:bg-slate-100"
                  aria-label="Account menu"
                >
                  <svg
                    className="w-5 h-5 text-slate-600"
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
                {dropdownOpen && (
                  <div className="absolute end-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white shadow-lg">
                    <button
                      onClick={handleLogout}
                      className="w-full text-right px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-xl"
                    >
                      تسجيل الخروج
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
