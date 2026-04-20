"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";

type TraderProfile = {
  national_id?: string;
  nafath_verified?: boolean;
  [key: string]: any;
};

type NafathStatus = {
  verified?: boolean;
  status?: string;
  [key: string]: any;
};

const mockProfile: TraderProfile = {
  national_id: "1234567890",
  nafath_verified: false,
};

export default function TraderNafathPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [nafathStatus, setNafathStatus] = useState<NafathStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isDevMode, setIsDevMode] = useState(false);

  useEffect(() => {
    if (!hasRealToken) {
      setIsDevMode(true);
      setProfile(mockProfile);
      setNafathStatus({ verified: false, status: "PENDING" });
      setLoading(false);
      return;
    }
    const t = getTraderToken();
    if (!t) {
      setLoading(false);
      return;
    }
    setToken(t);
    setIsDevMode(false);
    loadData(t);
  }, [router, hasRealToken]);

  async function loadData(t: string) {
    try {
      setLoading(true);
      const [profileData, statusData] = await Promise.all([
        authenticatedFetch("/api/v1/trader/me/", t),
        authenticatedFetch("/api/v1/trader/nafath/status/", t).catch(() => null),
      ]);
      setProfile(profileData);
      setNafathStatus(statusData);
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.replace("/trader/login");
      } else {
        setError(formatAuthErrorPayload(err?.data, "حدث خطأ في تحميل البيانات"));
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify() {
    if (isDevMode) {
      setError("متاح بعد تسجيل الدخول");
      return;
    }

    if (!token || !profile?.national_id) return;

    setVerifying(true);
    setError(null);

    try {
      await authenticatedFetch("/api/v1/trader/nafath/verify/", token, {
        method: "POST",
        body: JSON.stringify({
          national_id: profile.national_id,
          status: "APPROVED",
        }),
      });

      setSuccess(true);
      await loadData(token);
      setTimeout(() => {
        router.push("/trader/home");
      }, 2000);
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.push("/trader/login");
      } else {
        setError(formatAuthErrorPayload(err?.data, "حدث خطأ في التوثيق"));
      }
    } finally {
      setVerifying(false);
    }
  }

  if (loading && !isDevMode) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  const isVerified = profile?.nafath_verified === true || nafathStatus?.verified === true;

  return (
    <div className="min-h-screen bg-[#F7FAFF]">
      <Container className="py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">توثيق نفاذ</h1>
          <p className="text-slate-600">ربط حسابك مع نفاذ للتحقق من الهوية</p>
        </div>

        {/* Status Card */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">حالة التوثيق</h2>
          <div className="flex items-center gap-4">
            {isVerified ? (
              <>
                <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 border border-green-200 px-4 py-2 text-sm font-medium">
                  ✓ موثق
                </span>
                <p className="text-slate-600">تم توثيق هويتك بنجاح مع نفاذ</p>
              </>
            ) : (
              <>
                <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-4 py-2 text-sm font-medium">
                  غير موثق
                </span>
                <p className="text-slate-600">لم يتم توثيق هويتك بعد</p>
              </>
            )}
          </div>
        </Card>

        {!isVerified && (
          <Card className="p-6 max-w-2xl">
            {success ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-4">✓</div>
                <h2 className="text-2xl font-bold mb-2 text-green-600">تم التوثيق</h2>
                <p className="text-slate-600 mb-4">
                  تم ربط حسابك مع نفاذ بنجاح. سيتم إعادة توجيهك...
                </p>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-bold mb-4">توثيق نفاذ الآن</h2>

                {error && (
                  <Card className="p-4 mb-4 bg-red-50 border-red-200">
                    <p className="text-sm text-red-800">{error}</p>
                  </Card>
                )}

                <div className="space-y-4">
                  <p className="text-slate-600">
                    للتحقق من هويتك، يرجى الضغط على الزر أدناه لإكمال عملية التوثيق مع نفاذ.
                  </p>

                  <Button
                    onClick={handleVerify}
                    disabled={isDevMode || verifying || !profile?.national_id}
                    className="w-full md:w-auto"
                    title={isDevMode ? "متاح بعد تسجيل الدخول" : undefined}
                  >
                    {verifying ? "جاري التوثيق..." : "ربط نفاذ"}
                  </Button>

                  {!profile?.national_id && (
                    <p className="text-xs text-slate-500">
                      لا يمكن إكمال التوثيق بدون رقم الهوية
                    </p>
                  )}
                </div>
              </>
            )}
          </Card>
        )}

        {!isVerified && (
          <Card className="p-4 mt-6 bg-amber-50 border-amber-200">
            <p className="text-sm font-semibold text-amber-900">
              ⚠️ يجب ربط نفاذ لتفعيل التمويل. لن تتمكن من تقديم طلبات تمويل حتى يتم توثيق هويتك.
            </p>
          </Card>
        )}
      </Container>
    </div>
  );
}
