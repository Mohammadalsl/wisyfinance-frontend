"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Badge from "@/app/_components/ui/Badge";
import { devBypassEnabled } from "@/app/_lib/runtime";
import { mockPartnerProfile, mockIntegration } from "../_lib/devMock";
import { getPartnerIntegrationChecklist } from "../_lib/partnerIntegrationReadiness";
import {
  partnerAuthenticatedFetch,
  clearPartnerTokens,
  loadPartnerIntegration,
} from "../_lib/http";

type PartnerProfile = {
  name?: string;
  display_name?: string;
  official_email?: string;
  status?: string;
  created_at?: string;
  [key: string]: any;
};

type Integration = {
  api_key_id?: string;
  auth_type?: string;
  is_active?: boolean;
  webhook_url?: string;
  ip_allowlist?: string[];
  last_used_at?: string;
  rotated_at?: string;
  [key: string]: any;
};

export default function PartnerHomePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [integration, setIntegration] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasRealToken, setHasRealToken] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const token = localStorage.getItem("partner_access");

    if (!token) {
      if (!devBypassEnabled) {
        router.replace("/partner/login");
        return;
      }
      setProfile(mockPartnerProfile as PartnerProfile);
      setIntegration(mockIntegration as Integration);
      setLoading(false);
      setHasRealToken(false);
      return;
    }
    setHasRealToken(true);
    loadData(token);
  }, [router]);

  async function loadData(token: string) {
    try {
      setLoading(true);
      const [profileData, integRes] = await Promise.all([
        partnerAuthenticatedFetch("/api/v1/partner/me/", token),
        loadPartnerIntegration(token),
      ]);

      setProfile(profileData);
      if (integRes.ok) {
        setIntegration(integRes.integration as Integration | null);
      }
    } catch (err: any) {
      if (err?.status === 401) {
        clearPartnerTokens();
        router.replace("/partner/login");
      }
    } finally {
      setLoading(false);
    }
  }

  function getStatusBadge(status?: string) {
    if (status === "PENDING") return "بانتظار الموافقة";
    if (status === "APPROVED") return "مفعل";
    return status || "—";
  }

  if (loading) {
    return (
      <main>
        <div className="p-8 text-center text-slate-600">
          جاري التحميل...
        </div>
      </main>
    );
  }

  const isPending = profile?.status === "PENDING";
  const isApproved = profile?.status === "APPROVED";

  const checklist = getPartnerIntegrationChecklist(profile, integration);

  return (
    <main>
      <div className="p-6 md:p-8">
        {/* Dev Mode Banner - main banner is in PartnerShell */}

        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">لوحة الشريك</h1>
          <p className="text-slate-600 mb-4">
            نظرة عامة تساعد منصتك على النمو وزيادة الحصة السوقية عبر تمويل المتداولين.
          </p>
          <div className="flex items-center gap-3 mb-4">
            <Badge>{getStatusBadge(profile?.status)}</Badge>
          </div>
          {isPending ? (
            <Card className="p-4 bg-amber-50 border-amber-200">
              <p className="text-sm text-amber-800">
                بانتظار الموافقة — سنجهز التكامل تلقائيًا بعد الموافقة
              </p>
            </Card>
          ) : isApproved ? (
            <div className="flex gap-3">
              <Link href="/partner/integration">
                <Button>ابدأ تفعيل التكامل</Button>
              </Link>
              <Link href="/partner/webhooks">
                <Button variant="secondary">إعدادات الويبهوك</Button>
              </Link>
            </div>
          ) : null}
        </div>

        {/* Integration Readiness Checklist */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">قائمة جاهزية التكامل</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center ${checklist.registered ? "bg-green-500 text-white" : "bg-slate-200"}`}>
                {checklist.registered ? "✓" : ""}
              </div>
              <span className="text-sm">تم التسجيل</span>
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center ${checklist.approved ? "bg-green-500 text-white" : "bg-slate-200"}`}>
                {checklist.approved ? "✓" : ""}
              </div>
              <span className="text-sm">تمت الموافقة</span>
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center ${checklist.keysGenerated ? "bg-green-500 text-white" : "bg-slate-200"}`}>
                {checklist.keysGenerated ? "✓" : ""}
              </div>
              <span className="text-sm">تم توليد المفاتيح</span>
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center ${checklist.webhookAdded ? "bg-green-500 text-white" : "bg-slate-200"}`}>
                {checklist.webhookAdded ? "✓" : ""}
              </div>
              <span className="text-sm">تم إضافة Webhook URL</span>
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center ${checklist.deliveryTestPassed ? "bg-green-500 text-white" : "bg-slate-200"}`}>
                {checklist.deliveryTestPassed ? "✓" : ""}
              </div>
              <span className="text-sm">تم اختبار الإرسال</span>
              {!checklist.deliveryTestPassed && (
                <Link href="/partner/webhooks">
                  <Button variant="secondary" className="text-xs">
                    اختبار الآن
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </Card>

        {/* Growth Value Card */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">كيف ويسي فاينانس تكبر حصتك السوقية</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-4">
            <Card className="p-4 bg-slate-50">
              <div className="text-sm font-semibold mb-1">رفع الإيداعات داخل منصتك</div>
            </Card>
            <Card className="p-4 bg-slate-50">
              <div className="text-sm font-semibold mb-1">زيادة نشاط التداول</div>
            </Card>
            <Card className="p-4 bg-slate-50">
              <div className="text-sm font-semibold mb-1">تحويل العملاء المترددين</div>
            </Card>
            <Card className="p-4 bg-slate-50">
              <div className="text-sm font-semibold mb-1">تقليل التسرب وزيادة LTV</div>
            </Card>
          </div>
          <p className="text-sm text-slate-600">
            ويسي فاينانس تموّل العميل → الإيداع يتم داخل منصتك → التداول يزيد عندك
          </p>
        </Card>

        {/* KPIs Row */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
          <Card className="p-5">
            <div className="text-sm text-slate-500 mb-2">متداولين ممولين</div>
            <div className="text-2xl font-bold text-slate-900">0</div>
          </Card>
          <Card className="p-5">
            <div className="text-sm text-slate-500 mb-2">إجمالي التمويل (SAR)</div>
            <div className="text-2xl font-bold text-slate-900">0.00</div>
          </Card>
          <Card className="p-5">
            <div className="text-sm text-slate-500 mb-2">إيداعات مؤكدة</div>
            <div className="text-2xl font-bold text-slate-900">0</div>
          </Card>
          <Card className="p-5">
            <div className="text-sm text-slate-500 mb-2">آخر استخدام للمفاتيح</div>
            <div className="text-sm font-medium text-slate-900">
              {integration?.last_used_at || "—"}
            </div>
          </Card>
        </div>

        {/* Activity Panel */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">النشاط</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <div className="text-sm text-slate-500 mb-1">Webhook URL</div>
              <div className="text-sm font-medium text-slate-900 truncate">
                {integration?.webhook_url || "غير محدد"}
              </div>
            </div>
            <div>
              <div className="text-sm text-slate-500 mb-1">آخر تدوير</div>
              <div className="text-sm font-medium text-slate-900">
                {integration?.rotated_at || "—"}
              </div>
            </div>
            <div>
              <div className="text-sm text-slate-500 mb-1">آخر استخدام</div>
              <div className="text-sm font-medium text-slate-900">
                {integration?.last_used_at || "—"}
              </div>
            </div>
          </div>
        </Card>
        </div>
    </main>
  );
}
