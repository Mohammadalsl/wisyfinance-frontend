"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Container from "./Container";

const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "support@wisyfinance.com";
const SUPPORT_PHONE = process.env.NEXT_PUBLIC_SUPPORT_PHONE?.trim();
const TERMS_URL = process.env.NEXT_PUBLIC_TERMS_URL?.trim();
const PRIVACY_URL = process.env.NEXT_PUBLIC_PRIVACY_URL?.trim();

const TRADER_AUTH_PATHS = /^\/trader\/(login|register|otp)(\/|$)/;

export type SiteFooterProps = {
  /** Override detected contact link (default: /contact or /trader/contact-us in portal) */
  contactHref?: string;
};

function defaultContactHref(pathname: string | null): string {
  if (!pathname) return "/contact";
  if (pathname.startsWith("/trader/") && !TRADER_AUTH_PATHS.test(pathname)) {
    return "/trader/contact-us";
  }
  return "/contact";
}

export default function SiteFooter({ contactHref: contactHrefProp }: SiteFooterProps) {
  const pathname = usePathname();
  const contactHref = contactHrefProp ?? defaultContactHref(pathname);
  const year = new Date().getFullYear();

  return (
    <footer
      className="mt-auto border-t border-slate-200/90 bg-white/90 backdrop-blur-sm"
      dir="rtl"
    >
      <Container className="py-10 sm:py-12">
        <div className="grid gap-10 sm:gap-8 md:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1677ff]/40"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#1677ff] text-white font-bold text-xs">
                W
              </span>
              <span className="text-base font-semibold text-slate-900">WisyFinance</span>
            </Link>
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
              ويسي فاينانس منصة تمويل ذكية تربط المتداولين بالمنصات المالية بسهولة وأمان.
            </p>
          </div>

          {/* Quick links */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
              روابط سريعة
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/"
                  className="text-slate-700 hover:text-[#1677ff] transition-colors"
                >
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link
                  href="/trader/login"
                  className="text-slate-700 hover:text-[#1677ff] transition-colors"
                >
                  المتداول
                </Link>
              </li>
              <li>
                <Link
                  href="/partner/register"
                  className="text-slate-700 hover:text-[#1677ff] transition-colors"
                >
                  المنصات
                </Link>
              </li>
              <li>
                <Link
                  href={contactHref}
                  className="text-slate-700 hover:text-[#1677ff] transition-colors font-medium"
                >
                  تواصل معنا
                </Link>
              </li>
              <li>
                {TERMS_URL ? (
                  <a
                    href={TERMS_URL}
                    className="text-slate-700 hover:text-[#1677ff] transition-colors"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    الشروط والأحكام
                  </a>
                ) : (
                  <Link
                    href="/terms"
                    className="text-slate-700 hover:text-[#1677ff] transition-colors"
                  >
                    الشروط والأحكام
                  </Link>
                )}
              </li>
              <li>
                {PRIVACY_URL ? (
                  <a
                    href={PRIVACY_URL}
                    className="text-slate-700 hover:text-[#1677ff] transition-colors"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    سياسة الخصوصية
                  </a>
                ) : (
                  <Link
                    href="/privacy"
                    className="text-slate-700 hover:text-[#1677ff] transition-colors"
                  >
                    سياسة الخصوصية
                  </Link>
                )}
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
              الدعم والتواصل
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-700">
              <li>
                <span className="text-slate-500 block text-xs mb-0.5">البريد الإلكتروني</span>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="font-mono text-[13px] text-[#1677ff] hover:underline break-all"
                  dir="ltr"
                >
                  {SUPPORT_EMAIL}
                </a>
              </li>
              {SUPPORT_PHONE ? (
                <li>
                  <span className="text-slate-500 block text-xs mb-0.5">رقم التواصل</span>
                  <a
                    href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`}
                    className="font-mono tabular-nums text-[#1677ff] hover:underline"
                    dir="ltr"
                  >
                    {SUPPORT_PHONE}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200/80 text-center text-xs text-slate-500">
          جميع الحقوق محفوظة © ويسي فاينانس {year}
        </div>
      </Container>
    </footer>
  );
}
