"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

const navItems = [
  { href: "/trader/home", label: "الرئيسية", icon: "🏠" },
  { href: "/trader/funding", label: "التمويل", icon: "💰" },
  { href: "/trader/installments", label: "الدفعات", icon: "💳" },
  { href: "/trader/platforms", label: "المنصات", icon: "🔗" },
  { href: "/trader/contact-us", label: "تواصل معنا", icon: "✉️" },
  { href: "/trader/settings", label: "الإعدادات", icon: "⚙️" },
];

export default function MobileBottomNav() {
  const pathname = usePathname();

  const getActivePath = () => {
    if (pathname === "/trader/home") return "/trader/home";
    if (pathname?.startsWith("/trader/funding")) return "/trader/funding";
    if (pathname?.startsWith("/trader/installments") || pathname?.startsWith("/trader/payments")) return "/trader/installments";
    if (pathname?.startsWith("/trader/platforms") || pathname?.startsWith("/trader/trading-link")) return "/trader/platforms";
    if (pathname?.startsWith("/trader/contact-us")) return "/trader/contact-us";
    if (pathname?.startsWith("/trader/settings")) return "/trader/settings";
    return null;
  };

  const activePath = getActivePath();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-50 md:hidden">
      <div className="flex items-stretch justify-between h-16 px-0.5 gap-0.5 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = activePath === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 flex-1 min-w-0 h-full transition-colors relative py-1 ${
                isActive ? "text-[#1677ff]" : "text-slate-600"
              }`}
            >
              <span className="text-base shrink-0">{item.icon}</span>
              <span className="text-[10px] sm:text-[11px] font-medium text-center leading-tight px-0.5 line-clamp-2">
                {item.label}
              </span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1677ff]"></span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
