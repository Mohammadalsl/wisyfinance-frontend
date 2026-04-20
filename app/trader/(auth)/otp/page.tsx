"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import TopNav from "@/app/_components/TopNav";
import SiteFooter from "@/app/_components/SiteFooter";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import Button from "@/app/_components/ui/Button";
import { API_BASE_URL, apiFetch } from "@/app/_lib/api";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { readCooldownSeconds } from "@/app/_lib/otpResendCooldown";
import {
  fetchTraderDevOtpToTerminal,
  isDevTerminalLogEnabled,
  loggedFetch,
} from "@/app/_lib/devlog";
import { devToolsUiEnabled } from "@/app/_lib/runtime";
import { setTraderTokens } from "@/app/trader/_lib/auth";

function TraderOtpPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [resendBanner, setResendBanner] = useState<string | null>(null);
  const [fetchingDevOtp, setFetchingDevOtp] = useState(false);
  const [error, setError] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [channel, setChannel] = useState("");

  useEffect(() => {
    let pendingId = sessionStorage.getItem("trader_pending_identifier");
    let pendingChannel = sessionStorage.getItem("trader_pending_channel");

    if (!pendingId || !pendingChannel) {
      const qId = searchParams.get("identifier");
      const qCh = searchParams.get("otp_channel");
      if (qId && qCh) {
        pendingId = decodeURIComponent(qId);
        pendingChannel = decodeURIComponent(qCh);
        sessionStorage.setItem("trader_pending_identifier", pendingId);
        sessionStorage.setItem("trader_pending_channel", pendingChannel);
      }
    }

    if (!pendingId || !pendingChannel) {
      setError("لم يتم العثور على بيانات الطلب. يرجى المحاولة مرة أخرى.");
      return;
    }

    setIdentifier(pendingId);
    setChannel(pendingChannel);
    if (isDevTerminalLogEnabled()) {
      void fetchTraderDevOtpToTerminal(pendingId);
    }
  }, [searchParams]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const id = window.setInterval(() => {
      setCooldownLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownLeft > 0 ? 1 : 0]);

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier || !channel) return;

    setError("");
    setResendBanner(null);
    setLoading(true);

    try {
      const res = await loggedFetch(
        `${API_BASE_URL}/api/v1/trader/auth/verify-otp/`,
        "/api/v1/trader/auth/verify-otp/",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier,
            otp_channel: channel,
            otp,
          }),
        }
      );

      let data: unknown = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        setError(formatAuthErrorPayload(data, "رمز غير صحيح"));
        return;
      }

      const body = data as Record<string, unknown>;
      if (body?.access) {
        setTraderTokens(
          String(body.access),
          body.refresh != null ? String(body.refresh) : undefined
        );
      }

      sessionStorage.removeItem("trader_pending_identifier");
      sessionStorage.removeItem("trader_pending_channel");

      router.push("/trader/home");
    } catch {
      setError("تعذر التحقق من الرمز. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!identifier || !channel) return;

    setError("");
    setResendBanner(null);
    setResending(true);

    try {
      const data = await apiFetch("/api/v1/trader/auth/resend-otp/", {
        method: "POST",
        body: JSON.stringify({
          identifier,
          otp_channel: channel,
        }),
      });

      const cd = readCooldownSeconds(data);
      if (cd != null) setCooldownLeft(cd);

      const detail = (data as { detail?: unknown })?.detail;
      setResendBanner(
        typeof detail === "string" && detail.trim()
          ? detail.trim()
          : "تم إعادة إرسال رمز التحقق."
      );

      if (isDevTerminalLogEnabled()) {
        void fetchTraderDevOtpToTerminal(identifier);
      }
    } catch (err: any) {
      const cd = readCooldownSeconds(err?.data);
      if (cd != null) setCooldownLeft(cd);
      setError(formatAuthErrorPayload(err?.data, "حدث خطأ في إعادة الإرسال"));
    } finally {
      setResending(false);
    }
  }

  async function handleDevLastOtp() {
    if (!devToolsUiEnabled) return;
    if (process.env.NODE_ENV === "production") return;
    setFetchingDevOtp(true);
    setError("");
    try {
      const o = await fetchTraderDevOtpToTerminal(identifier);
      if (o) setOtp(o);
      else setError("تعذر جلب رمز التجربة.");
    } catch {
      setError("تعذر جلب رمز التجربة.");
    } finally {
      setFetchingDevOtp(false);
    }
  }

  if (!identifier || !channel) {
    return (
      <main className="flex min-h-screen flex-col">
        <TopNav />
        <section className="relative flex-1 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-[#1677ff]/10 via-white to-transparent" />
          <Container className="relative py-10 min-h-[50vh] flex items-center justify-center">
            <div className="w-full max-w-md">
              <Card className="p-6">
                <p className="text-sm text-slate-600 mb-4">
                  لم يتم العثور على بيانات الطلب. يرجى المحاولة مرة أخرى.
                </p>
                <Link href="/trader/login">
                  <Button className="w-full">العودة إلى تسجيل الدخول</Button>
                </Link>
              </Card>
            </div>
          </Container>
        </section>
        <SiteFooter contactHref="/contact" />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />
      <section className="relative flex-1 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1677ff]/10 via-white to-transparent" />
        <Container className="relative py-10 min-h-[60vh] flex items-center justify-center">
          <div className="w-full max-w-md">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold">رمز التحقق</h1>
              <p className="mt-2 text-slate-600 text-sm">
                أدخل رمز التحقق المُرسل
              </p>
            </div>

            <Card className="p-6">
              {resendBanner ? (
                <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
                  {resendBanner}
                </div>
              ) : null}
              {error ? (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </div>
              ) : null}

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    أدخل رمز التحقق
                  </label>
                  <Input
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="123456"
                    required
                  />
                </div>

                <Button disabled={loading} type="submit" className="w-full">
                  {loading ? "جاري التحقق..." : "تأكيد"}
                </Button>

                <div className="flex gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resending || cooldownLeft > 0}
                    className="flex-1 text-sm text-slate-600 hover:text-slate-900 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {resending
                      ? "جاري الإرسال..."
                      : cooldownLeft > 0
                        ? `إعادة إرسال الرمز (${cooldownLeft} ث)`
                        : "إعادة إرسال رمز التحقق"}
                  </button>
                  <Link
                    href="/trader/login"
                    className="flex-1 text-sm text-slate-600 hover:text-slate-900 text-center"
                  >
                    ← العودة
                  </Link>
                </div>

                {devToolsUiEnabled ? (
                  <button
                    type="button"
                    onClick={handleDevLastOtp}
                    disabled={fetchingDevOtp}
                    className="w-full text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl py-2 hover:bg-amber-100 disabled:opacity-60"
                  >
                    {fetchingDevOtp ? "جاري الجلب..." : "تجربة: جلب آخر OTP (بيئة تطوير)"}
                  </button>
                ) : null}
              </form>
            </Card>
          </div>
        </Container>
      </section>
      <SiteFooter contactHref="/contact" />
    </main>
  );
}

export default function TraderOtpPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen flex-col">
          <TopNav />
          <Container className="flex-1 py-20 text-center text-slate-600">جاري التحميل...</Container>
          <SiteFooter contactHref="/contact" />
        </main>
      }
    >
      <TraderOtpPageInner />
    </Suspense>
  );
}
