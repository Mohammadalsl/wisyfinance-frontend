"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import TopNav from "@/app/_components/TopNav";
import SiteFooter from "@/app/_components/SiteFooter";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import Button from "@/app/_components/ui/Button";
import { API_BASE_URL } from "@/app/_lib/api";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { fetchTraderDevOtpToTerminal, loggedFetch } from "@/app/_lib/devlog";

export default function TraderLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Auto-detect channel
      const otp_channel = identifier.includes("@") ? "EMAIL" : "SMS";

      await loggedFetch(
        `${API_BASE_URL}/api/v1/trader/auth/request-otp/`,
        "/api/v1/trader/auth/request-otp/",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier,
            otp_channel,
          }),
        }
      );

      void fetchTraderDevOtpToTerminal(identifier);

      // Store pending
      sessionStorage.setItem("trader_pending_identifier", identifier);
      sessionStorage.setItem("trader_pending_channel", otp_channel);

      router.push("/trader/otp");
    } catch (err: any) {
      setError(formatAuthErrorPayload(err?.data, "حدث خطأ أثناء إرسال الرمز"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />
      <section className="relative flex-1 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1677ff]/10 via-white to-transparent" />
        <Container className="relative py-10 min-h-[60vh] flex items-center justify-center">
          <div className="w-full max-w-md">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold">تسجيل الدخول</h1>
              <p className="mt-2 text-slate-600 text-sm">
                أدخل بياناتك لإرسال رمز التحقق
              </p>
            </div>

            <Card className="p-6">
              {error && (
                <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">
                  {error}
                </div>
              )}

              <div className="mb-4 rounded-xl bg-green-50 border border-green-200 p-3 text-sm text-green-800">
                إذا كان الحساب موجودًا، سيتم إرسال رمز التحقق.
              </div>

              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    المعرف
                  </label>
                  <Input
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="رقم الجوال أو البريد أو الهوية"
                    required
                  />
                </div>

                <Button disabled={loading} type="submit" className="w-full">
                  {loading ? "جاري الإرسال..." : "إرسال رمز التحقق"}
                </Button>

                <p className="text-center text-sm text-slate-600">
                  ليس لديك حساب؟{" "}
                  <Link
                    href="/trader/register"
                    className="text-[#1677ff] hover:underline"
                  >
                    سجّل الآن
                  </Link>
                </p>
              </form>
            </Card>
          </div>
        </Container>
      </section>
      <SiteFooter contactHref="/contact" />
    </main>
  );
}
