import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "WisyFinance",
  description: "WisyFinance — منصة تمويل للمتداولين والشركاء",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-[#F7FAFF] text-slate-900">
        {children}
      </body>
    </html>
  );
}
