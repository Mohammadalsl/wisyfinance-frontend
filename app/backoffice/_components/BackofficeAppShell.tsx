"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/app/_components/ui/cn";
import { getStaffDisplayName } from "@/app/backoffice/_lib/staffIdentity";

type NavItem = { href: string; label: string; match?: (p: string) => boolean };
type NavGroup = { title: string; items: NavItem[] };

const nav: NavGroup[] = [
  {
    title: "عام",
    items: [
      {
        href: "/backoffice/dashboard",
        label: "لوحة التحكم",
        match: (p) => p === "/backoffice/dashboard",
      },
    ],
  },
  {
    title: "التواصل",
    items: [
      {
        href: "/backoffice/communications",
        label: "نظرة عامة",
        match: (p) => p === "/backoffice/communications",
      },
      {
        href: "/backoffice/communications/send",
        label: "إرسال",
        match: (p) => p.startsWith("/backoffice/communications/send"),
      },
      {
        href: "/backoffice/communications/history",
        label: "السجل",
        match: (p) => p.startsWith("/backoffice/communications/history"),
      },
      {
        href: "/backoffice/communications/notes",
        label: "ملاحظات داخلية",
        match: (p) => p.startsWith("/backoffice/communications/notes"),
      },
    ],
  },
  {
    title: "العمليات",
    items: [
      {
        href: "/backoffice/audit",
        label: "سجل التدقيق",
        match: (p) => p.startsWith("/backoffice/audit"),
      },
    ],
  },
  {
    title: "البريد",
    items: [
      {
        href: "/backoffice/emails/templates",
        label: "القوالب",
        match: (p) => p.startsWith("/backoffice/emails/templates"),
      },
      {
        href: "/backoffice/emails/outreach",
        label: "مراسلة",
        match: (p) => p.startsWith("/backoffice/emails/outreach"),
      },
      {
        href: "/backoffice/emails/logs",
        label: "تسليم البريد",
        match: (p) => p.startsWith("/backoffice/emails/logs"),
      },
    ],
  },
];

function isActive(pathname: string, item: NavItem) {
  if (item.match) return item.match(pathname);
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export default function BackofficeAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const [staffName] = useState(() =>
    typeof window === "undefined" ? "" : getStaffDisplayName()
  );

  return (
    <div className="flex min-h-screen bg-[#f6f8fc] text-slate-900" dir="rtl">
      <aside className="hidden w-64 shrink-0 border-e border-slate-200/80 bg-white lg:block">
        <div className="flex h-full flex-col">
          <div className="border-b border-slate-100 px-4 py-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1677ff]">
              WisyFinance
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">لوحة العمليات</p>
            <p className="text-xs text-slate-500">نظام داخلي للموظفين</p>
          </div>
          <nav className="flex-1 overflow-y-auto px-2 py-4">
            {nav.map((group) => (
              <div key={group.title} className="mb-6">
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {group.title}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={cn(
                          "block rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                          isActive(pathname, item)
                            ? "bg-slate-900 text-white"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        )}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3 lg:hidden">
              <Link
                href="/backoffice/dashboard"
                className="text-sm font-semibold text-slate-900"
              >
                WisyFinance Ops
              </Link>
            </div>
            <div className="ms-auto flex flex-wrap items-center gap-3">
              <div className="hidden text-xs text-slate-500 sm:block">
                <span className="text-slate-400">الجلسة: </span>
                <span className="font-medium text-slate-800">
                  {staffName || "غير محدد — اضبط الهوية من التواصل"}
                </span>
              </div>
              <Link
                href="/backoffice/communications/send"
                className="rounded-lg bg-[#1677ff] px-3 py-2 text-xs font-semibold text-white hover:brightness-95"
              >
                إرسال سريع
              </Link>
            </div>
          </div>
          <MobileNav pathname={pathname} />
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

function MobileNav({ pathname }: { pathname: string }) {
  return (
    <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-2 py-2 lg:hidden">
      {nav.flatMap((g) => g.items).map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap",
            isActive(pathname, item)
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700"
          )}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
