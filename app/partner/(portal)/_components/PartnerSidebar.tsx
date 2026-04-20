"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Badge from "@/app/_components/ui/Badge";
import { clearPartnerTokens } from "@/app/partner/(portal)/_lib/http";

type PartnerSidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  displayName?: string;
  status?: string;
  integration?: {
    api_key_id?: string;
    webhook_url?: string;
  };
  hasRealToken?: boolean;
};

function getStatusBadge(status?: string) {
  if (status === "PENDING") return "بانتظار الموافقة";
  if (status === "APPROVED") return "مفعل";
  return status || "—";
}

const navLinks = [
  { href: "/partner/home", label: "الرئيسية" },
  { href: "/partner/integration", label: "التكامل" },
  { href: "/partner/webhooks", label: "الويبهوك" },
  { href: "/partner/funding/requests", label: "طلبات التمويل" },
  { href: "/partner/docs", label: "دليل المطورين" },
  { href: "/partner/settings", label: "الإعدادات" },
];

export default function PartnerSidebar({
  isOpen,
  onClose,
  displayName,
  status,
  integration,
  hasRealToken = false,
}: PartnerSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  function handleLogout() {
    clearPartnerTokens();
    router.push("/partner/login");
  }

  // Determine next step
  const nextStep = !integration?.api_key_id
    ? { text: "توليد مفاتيح API", href: "/partner/integration" }
    : !integration?.webhook_url
    ? { text: "إضافة Webhook URL", href: "/partner/integration" }
    : null;

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar: w-72 shrink-0 in flow at md+; drawer fixed below md */}
      <aside
        className={`h-full w-72 shrink-0 flex-none border-e border-slate-200 bg-white transition-transform duration-300 ease-in-out max-md:fixed max-md:right-0 max-md:top-0 max-md:z-50 ${
          isOpen ? "max-md:translate-x-0" : "max-md:translate-x-full"
        } md:static md:z-auto md:translate-x-0`}
      >
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">لوحة الشريك</h2>
              <button
                onClick={onClose}
                className="md:hidden p-1 rounded-lg hover:bg-slate-100"
                aria-label="إغلاق القائمة"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            {displayName && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-600">{displayName}</span>
                {status && <Badge>{getStatusBadge(status)}</Badge>}
              </div>
            )}
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href || pathname?.startsWith(link.href + "/");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => {
                    // Close mobile menu on navigation
                    if (window.innerWidth < 768) {
                      onClose();
                    }
                  }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? "border-s-2 border-[#1677ff] bg-[#1677ff]/10 text-[#1677ff]"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Next Step Box */}
          {nextStep && (
            <div className="p-4 border-t border-slate-200">
              <Card className="p-4 bg-amber-50 border-amber-200">
                <p className="text-sm font-semibold text-amber-900 mb-2">
                  الخطوة التالية
                </p>
                <p className="text-xs text-amber-800 mb-3">{nextStep.text}</p>
                <Link href={nextStep.href}>
                  <Button variant="secondary" className="w-full text-xs">
                    الانتقال إلى {nextStep.text}
                  </Button>
                </Link>
              </Card>
            </div>
          )}

          {/* Logout Button - Only show if real token exists */}
          {hasRealToken && (
            <div className="p-4 border-t border-slate-200">
              <button
                onClick={handleLogout}
                className="w-full px-4 py-3 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 text-right"
              >
                تسجيل الخروج
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
