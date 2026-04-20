"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/app/_components/ui/cn";

const tabs = [
  { href: "/backoffice/emails/templates", label: "القوالب", match: (p: string) => p.includes("/templates") },
  { href: "/backoffice/emails/outreach", label: "مراسلة", match: (p: string) => p.includes("/outreach") },
  { href: "/backoffice/emails/logs", label: "التسليم", match: (p: string) => p.includes("/logs") },
];

export default function EmailStudioSubnav() {
  const pathname = usePathname() || "";

  return (
    <div className="mb-6 border-b border-slate-200">
      <div className="flex gap-1 overflow-x-auto pb-px">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              t.match(pathname)
                ? "border-[#1677ff] text-[#1677ff]"
                : "border-transparent text-slate-600 hover:text-slate-900"
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
