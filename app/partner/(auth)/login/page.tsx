"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import TopNav from "@/app/_components/TopNav";
import SiteFooter from "@/app/_components/SiteFooter";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Input from "@/app/_components/ui/Input";
import Button from "@/app/_components/ui/Button";
import Badge from "@/app/_components/ui/Badge";
import { apiFetch } from "@/app/_lib/api";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { logPartnerOtpNotAvailableFromApi } from "@/app/_lib/devlog";
import { readCooldownSeconds } from "@/app/_lib/otpResendCooldown";
import { setPartnerTokens } from "@/app/partner/(portal)/_lib/http";

const SS_ID = "partner_pending_identifier";
const SS_CHANNEL = "partner_pending_channel";

function channelLabel(ch: string) {
  if (ch === "email") return "البريد الإلكتروني";
  return ch;
}

export default function PartnerLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"login" | "verify">("login");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [channel, setChannel] = useState("email");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [resendSuccess, setResendSuccess] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const id = sessionStorage.getItem(SS_ID);
    const ch = sessionStorage.getItem(SS_CHANNEL);
    if (id?.trim() && ch?.trim()) {
      setIdentifier(id);
      setChannel(ch);
      setStep("verify");
    }
  }, []);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const id = window.setInterval(() => {
      setCooldownLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownLeft > 0 ? 1 : 0]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await apiFetch("/api/v1/partner/auth/login/", {
        method: "POST",
        body: JSON.stringify({
          identifier,
          password,
          channel,
        }),
      });

      logPartnerOtpNotAvailableFromApi();
      sessionStorage.setItem(SS_ID, identifier.trim());
      sessionStorage.setItem(SS_CHANNEL, channel);
      setStep("verify");
    } catch (err: any) {
      setError(formatAuthErrorPayload(err?.data, "بيانات غير صحيحة"));
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    const id = identifier.trim();
    if (!id || !channel) return;

    setError("");
    setResendSuccess(null);
    setResending(true);

    try {
      const data = await apiFetch("/api/v1/partner/auth/resend-otp/", {
        method: "POST",
        body: JSON.stringify({ identifier: id, channel }),
      });

      const cd = readCooldownSeconds(data);
      if (cd != null) setCooldownLeft(cd);

      const detail = (data as { detail?: unknown })?.detail;
      setResendSuccess(
        typeof detail === "string" && detail.trim()
          ? detail.trim()
          : "تم إعادة إرسال رمز التحقق."
      );
    } catch (err: any) {
      const cd = readCooldownSeconds(err?.data);
      if (cd != null) setCooldownLeft(cd);
      setError(formatAuthErrorPayload(err?.data, "تعذر إعادة إرسال رمز التحقق"));
    } finally {
      setResending(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResendSuccess(null);
    setLoading(true);

    try {
      const data = await apiFetch<{ access?: string; refresh?: string }>(
        "/api/v1/partner/auth/verify-otp/",
        {
          method: "POST",
          body: JSON.stringify({
            identifier: identifier.trim(),
            channel,
            otp,
          }),
        }
      );

      if (data.access) {
        setPartnerTokens(data.access, data.refresh ? String(data.refresh) : undefined);
      }

      sessionStorage.removeItem(SS_ID);
      sessionStorage.removeItem(SS_CHANNEL);

      router.push("/partner/home");
    } catch (err: any) {
      setError(formatAuthErrorPayload(err?.data, "رمز غير صحيح"));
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
              <Badge className="mb-4">دخول شريك</Badge>
              <h1 className="text-2xl font-bold">تسجيل الدخول للشركاء</h1>
              <p className="mt-2 text-slate-600 text-sm">
                {step === "login"
                  ? "أدخل بيانات الدخول الخاصة بك"
                  : "أدخل رمز التحقق المُرسل"}
              </p>
            </div>

            <Card className="p-6">
              {resendSuccess ? (
                <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
                  {resendSuccess}
                </div>
              ) : null}
              {error ? (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {error}
                </div>
              ) : null}

              {step === "login" ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      البريد الإلكتروني / اسم المنصة
                    </label>
                    <Input
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="email@example.com"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      كلمة المرور
                    </label>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      قناة OTP
                    </label>
                    <select
                      value={channel}
                      onChange={(e) => setChannel(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1677ff]/20"
                    >
                      <option value="email">البريد الإلكتروني</option>
                    </select>
                  </div>

                  <Button disabled={loading} type="submit" className="w-full">
                    {loading ? "جاري التحقق..." : "تسجيل الدخول"}
                  </Button>

                  <p className="text-center text-sm text-slate-600">
                    ليس لديك حساب؟{" "}
                    <Link
                      href="/partner/register"
                      className="text-[#1677ff] hover:underline"
                    >
                      سجّل منصتك
                    </Link>
                  </p>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs text-slate-600 space-y-1">
                    <p>
                      <span className="font-medium text-slate-700">المعرّف: </span>
                      <span className="font-mono ltr text-right inline-block">{identifier}</span>
                    </p>
                    <p>
                      <span className="font-medium text-slate-700">قناة التحقق: </span>
                      {channelLabel(channel)}
                    </p>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      رمز التحقق (OTP)
                    </label>
                    <Input
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="123456"
                      required
                    />
                  </div>

                  <Button disabled={loading} type="submit" className="w-full">
                    {loading ? "جاري التحقق..." : "تأكيد الرمز"}
                  </Button>

                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resending || cooldownLeft > 0}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {resending
                      ? "جاري إعادة الإرسال..."
                      : cooldownLeft > 0
                        ? `إعادة إرسال رمز التحقق (${cooldownLeft} ث)`
                        : "إعادة إرسال رمز التحقق"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sessionStorage.removeItem(SS_ID);
                      sessionStorage.removeItem(SS_CHANNEL);
                      setOtp("");
                      setError("");
                      setResendSuccess(null);
                      setCooldownLeft(0);
                      setStep("login");
                    }}
                    className="w-full text-sm text-slate-600 hover:text-slate-900"
                  >
                    ← العودة
                  </button>
                </form>
              )}
            </Card>
          </div>
        </Container>
      </section>
      <SiteFooter contactHref="/contact" />
    </main>
  );
}
