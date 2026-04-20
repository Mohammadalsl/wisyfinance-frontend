"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatAuthErrorPayload } from "@/app/_lib/formatAuthError";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import Input from "@/app/_components/ui/Input";
import { getTraderToken, clearTraderTokens } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { formatDateYMD, formatInt } from "@/app/_lib/format";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";
import { fetchApprovedPlatformsCatalog } from "@/app/trader/_lib/fetchApprovedPlatformsCatalog";
import { extractApiFieldErrors } from "@/app/trader/_lib/fundingApiErrors";
import {
  APPROVED_PLATFORMS_EMPTY_MESSAGE_AR,
  platformOptionLabel,
  platformCardInitial,
  businessTypeLabel,
  type ApprovedPlatform,
} from "@/app/trader/_lib/approvedPlatformUi";
import {
  isTradingLinkStatusConnected,
  normalizeTraderTradingLinkList,
  tradingLinkPlatformId,
} from "@/app/trader/_lib/tradingLinkUi";

type TradingLink = {
  id?: string;
  platform_id?: string;
  platform?: { id: number; name: string };
  status?: "CONNECTED" | "DISCONNECTED";
  external_account_ref?: string;
  connected_at?: string;
  [key: string]: any;
};

function formatDate(dateString?: string) {
  if (!dateString) return "—";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("ar-SA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    return dateString;
  }
}

export default function TraderPlatformsPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [links, setLinks] = useState<TradingLink[]>([]);
  const [approvedPlatforms, setApprovedPlatforms] = useState<ApprovedPlatform[]>([]);
  const [isDevMode, setIsDevMode] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<ApprovedPlatform | null>(null);
  const [selectedLink, setSelectedLink] = useState<TradingLink | null>(null);
  const [formData, setFormData] = useState({
    external_account_ref: "",
    deposit_iban: "",
    beneficiary_name: "",
    bank_name: "",
    reference_code: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "CONNECTED" | "DISCONNECTED">("all");

  useEffect(() => {
    if (!hasRealToken) {
      let cancelled = false;
      (async () => {
        setIsDevMode(true);
        setLoading(true);
        setLinks([]);
        const catalog = await fetchApprovedPlatformsCatalog();
        if (cancelled) return;
        setApprovedPlatforms(catalog);
        setLoading(false);
      })();
      return () => {
        cancelled = true;
      };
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
      const [linksData, catalog] = await Promise.all([
        authenticatedFetch("/api/v1/trader/trading-link/", t),
        fetchApprovedPlatformsCatalog(t),
      ]);
      setLinks(normalizeTraderTradingLinkList(linksData) as TradingLink[]);
      setApprovedPlatforms(catalog);
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.replace("/trader/login");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleConnect() {
    if (isDevMode) {
      setError("متاح بعد تسجيل الدخول");
      return;
    }

    if (!token || !selectedPlatform || !formData.external_account_ref.trim()) {
      setError("يرجى إدخال رقم الحساب الخارجي");
      return;
    }

    setConnecting(true);
    setError(null);
    setSuccess(null);
    setFieldErrors({});

    try {
      await authenticatedFetch("/api/v1/trader/trading-link/connect/", token, {
        method: "POST",
        body: JSON.stringify({
          platform_id: selectedPlatform.id,
          external_account_ref: formData.external_account_ref.trim(),
          deposit_iban: formData.deposit_iban.trim() || undefined,
          beneficiary_name: formData.beneficiary_name.trim() || undefined,
          bank_name: formData.bank_name.trim() || undefined,
          reference_code: formData.reference_code.trim() || undefined,
        }),
      });

      setSuccess("تم ربط المنصة بنجاح");
      setShowConnectModal(false);
      setFormData({
        external_account_ref: "",
        deposit_iban: "",
        beneficiary_name: "",
        bank_name: "",
        reference_code: "",
      });
      setSelectedPlatform(null);
      await loadData(token);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      if (err?.status === 401) {
        clearTraderTokens();
        router.push("/trader/login");
      } else if (err?.status === 400 && err?.data && typeof err.data === "object") {
        setFieldErrors(extractApiFieldErrors(err.data));
        setError("يرجى استكمال الحقول المطلوبة أو تصحيح البيانات.");
        setShowAdvanced(true);
      } else {
        setError(formatAuthErrorPayload(err?.data, "حدث خطأ في ربط المنصة"));
      }
    } finally {
      setConnecting(false);
    }
  }

  function getLinkForPlatform(platformId: number): TradingLink | undefined {
    const want = String(platformId);
    return links.find((link) => tradingLinkPlatformId(link) === want);
  }

  function isConnected(platformId: number): boolean {
    const want = String(platformId);
    return links.some(
      (link) =>
        isTradingLinkStatusConnected(link.status) && tradingLinkPlatformId(link) === want
    );
  }

  // Filtered platforms (catalog = approved platforms only)
  const filteredPlatforms = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return approvedPlatforms.filter((platform) => {
      const label = platformOptionLabel(platform).toLowerCase();
      const typeLine = businessTypeLabel(platform.business_type).toLowerCase();
      const desc = (platform.platform_description ?? "").toLowerCase();
      const matchesSearch =
        !q || label.includes(q) || typeLine.includes(q) || desc.includes(q);

      const connected = isConnected(platform.id);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "CONNECTED" && connected) ||
        (statusFilter === "DISCONNECTED" && !connected);

      return matchesSearch && matchesStatus;
    });
  }, [searchQuery, statusFilter, links, approvedPlatforms]);

  // Stats
  const stats = useMemo(() => {
    const connectedCount = links.filter((l) => isTradingLinkStatusConnected(l.status)).length;
    const disconnectedCount = approvedPlatforms.filter((p) => !isConnected(p.id)).length;
    const latestLink = links
      .filter((l) => isTradingLinkStatusConnected(l.status) && l.connected_at)
      .sort((a, b) => {
        const dateA = a.connected_at ? new Date(a.connected_at).getTime() : 0;
        const dateB = b.connected_at ? new Date(b.connected_at).getTime() : 0;
        return dateB - dateA;
      })[0];
    const latestDate = latestLink?.connected_at ? formatDateYMD(latestLink.connected_at, "DD/MM/YYYY") : "—";

    return { connectedCount, disconnectedCount, latestDate };
  }, [links, approvedPlatforms]);

  if (loading && !isDevMode) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7FAFF]">
      <Container className="py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 text-slate-800">المنصات</h1>
          <p className="text-slate-600 mb-4">إدارة منصات التداول المرتبطة</p>
          
          {/* Info Panel */}
          <Card className="p-5 bg-blue-50/50 border-blue-200 mb-6">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center flex-shrink-0 text-sm font-bold">
                !
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">لماذا ربط المنصة مطلوب؟</h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  ربط منصة التداول الخاصة بك يسمح لنا بمتابعة أداء حسابك وتمكينك من طلب التمويل. 
                  نحن نستخدم هذه المعلومات لتقييم طلبات التمويل وتحديد الحد المتاح لك.
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="p-4">
            <div className="text-sm text-slate-600 mb-1">متصل</div>
            <div className="text-2xl font-bold text-green-600 font-mono tabular-nums ltr text-right">{formatInt(stats.connectedCount)}</div>
          </Card>
          <Card className="p-4">
            <div className="text-sm text-slate-600 mb-1">غير متصل</div>
            <div className="text-2xl font-bold text-amber-600 font-mono tabular-nums ltr text-right">{formatInt(stats.disconnectedCount)}</div>
          </Card>
          <Card className="p-4">
            <div className="text-sm text-slate-600 mb-1">آخر ربط</div>
            <div className="text-lg font-semibold text-slate-900">{stats.latestDate}</div>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1">
            <Input
              type="text"
              placeholder="ابحث عن منصة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                statusFilter === "all"
                  ? "bg-[#1677ff] text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              الكل
            </button>
            <button
              onClick={() => setStatusFilter("CONNECTED")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                statusFilter === "CONNECTED"
                  ? "bg-[#1677ff] text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              متصل
            </button>
            <button
              onClick={() => setStatusFilter("DISCONNECTED")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                statusFilter === "DISCONNECTED"
                  ? "bg-[#1677ff] text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              غير متصل
            </button>
          </div>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <Card className="p-4 mb-6 bg-green-50 border-green-200">
            <p className="text-sm text-green-800">{success}</p>
          </Card>
        )}

        {error && (
          <Card className="p-4 mb-6 bg-red-50 border-red-200">
            <p className="text-sm text-red-800">{error}</p>
          </Card>
        )}

        {/* Platform Cards Grid */}
        {approvedPlatforms.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-slate-600 text-lg" role="status">
              {APPROVED_PLATFORMS_EMPTY_MESSAGE_AR}
            </p>
          </Card>
        ) : filteredPlatforms.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-slate-600 text-lg">لا توجد منصات تطابق عوامل التصفية</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPlatforms.map((platform) => {
              const link = getLinkForPlatform(platform.id);
              const connected = isConnected(platform.id);

              return (
                <Card
                  key={platform.id}
                  className="p-5 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-12 h-12 rounded-lg bg-[#1677ff] text-white flex items-center justify-center font-bold text-lg flex-shrink-0">
                      {platformCardInitial(platform)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold mb-1 truncate">{platformOptionLabel(platform)}</h3>
                      <p className="text-xs text-slate-500 mb-2">{businessTypeLabel(platform.business_type)}</p>
                      {connected ? (
                        <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 border border-green-200 px-2.5 py-0.5 text-xs font-medium">
                          متصل
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-800 border border-slate-200 px-2.5 py-0.5 text-xs font-medium">
                          غير متصل
                        </span>
                      )}
                    </div>
                  </div>

                  {connected && link ? (
                    <>
                      <div className="mb-3 space-y-2">
                        <div className="text-xs text-slate-600">
                          <span className="block mb-1">رقم الحساب الخارجي:</span>
                          <span className="font-mono font-medium text-slate-900 bg-slate-50 px-2 py-1 rounded block">{link.external_account_ref || "—"}</span>
                        </div>
                        <div className="text-xs text-slate-600">
                          <span className="block mb-1">آخر مزامنة:</span>
                          <span className="font-medium text-slate-900 font-mono tabular-nums ltr text-right block">{formatDateYMD(link.connected_at || "", "DD/MM/YYYY")}</span>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setSelectedLink(link);
                          setSelectedPlatform(platform);
                          setShowManageModal(true);
                        }}
                        className="w-full text-sm"
                      >
                        إدارة الربط
                      </Button>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-slate-500 mb-3">اربط حسابك لفتح التمويل.</p>
                      <Button
                        variant="primary"
                        onClick={() => {
                          setSelectedPlatform(platform);
                          setShowConnectModal(true);
                          setFormData({
                            external_account_ref: "",
                            deposit_iban: "",
                            beneficiary_name: "",
                            bank_name: "",
                            reference_code: "",
                          });
                          setFieldErrors({});
                        }}
                        disabled={isDevMode}
                        className="w-full text-sm"
                        title={isDevMode ? "متاح بعد تسجيل الدخول" : undefined}
                      >
                        ربط الآن
                      </Button>
                    </>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </Container>

      {/* Connect Modal */}
      {showConnectModal && selectedPlatform && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => {
            if (!connecting) {
              setShowConnectModal(false);
              setSelectedPlatform(null);
              setFormData({
                external_account_ref: "",
                deposit_iban: "",
                beneficiary_name: "",
                bank_name: "",
                reference_code: "",
              });
              setFieldErrors({});
              setError(null);
            }
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Card className="p-6 max-w-md w-full">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold">ربط منصة التداول</h3>
              <button
                onClick={() => {
                  if (!connecting) {
                    setShowConnectModal(false);
                    setSelectedPlatform(null);
                    setFormData({
                      external_account_ref: "",
                      deposit_iban: "",
                      beneficiary_name: "",
                      bank_name: "",
                      reference_code: "",
                    });
                    setFieldErrors({});
                    setError(null);
                  }
                }}
                className="text-slate-500 hover:text-slate-900 disabled:opacity-50"
                disabled={connecting}
              >
                ✕
              </button>
            </div>

            <div className="mb-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-[#1677ff] text-white flex items-center justify-center font-bold">
                  {platformCardInitial(selectedPlatform)}
                </div>
                <div>
                  <div className="font-semibold">{platformOptionLabel(selectedPlatform)}</div>
                  <div className="text-xs text-slate-500">
                    {businessTypeLabel(selectedPlatform.business_type)}
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium mb-2 text-right">
                رقم الحساب الخارجي <span className="text-red-600">*</span>
              </label>
              <Input
                type="text"
                value={formData.external_account_ref}
                onChange={(e) =>
                  setFormData({ ...formData, external_account_ref: e.target.value })
                }
                placeholder="مثال: ext-1"
                disabled={connecting || isDevMode}
                className="w-full"
              />
              {fieldErrors.external_account_ref && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.external_account_ref}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((s) => !s)}
              className="text-sm text-[#1677ff] hover:underline mb-3"
            >
              {showAdvanced ? "إخفاء المتقدم" : "متقدم (اختياري) — IBAN والبنك والمرجع"}
            </button>

            {showAdvanced && (
              <div className="space-y-4 mb-6 border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                <div>
                  <label className="block text-sm font-medium mb-2 text-right">IBAN الإيداع</label>
                  <Input
                    value={formData.deposit_iban}
                    onChange={(e) => setFormData({ ...formData, deposit_iban: e.target.value })}
                    placeholder="SA..."
                    disabled={connecting || isDevMode}
                    className="font-mono text-sm"
                  />
                  {fieldErrors.deposit_iban && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.deposit_iban}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-right">اسم المستفيد</label>
                  <Input
                    value={formData.beneficiary_name}
                    onChange={(e) => setFormData({ ...formData, beneficiary_name: e.target.value })}
                    disabled={connecting || isDevMode}
                  />
                  {fieldErrors.beneficiary_name && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.beneficiary_name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-right">اسم البنك</label>
                  <Input
                    value={formData.bank_name}
                    onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                    disabled={connecting || isDevMode}
                  />
                  {fieldErrors.bank_name && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.bank_name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-right">رمز المرجع</label>
                  <Input
                    value={formData.reference_code}
                    onChange={(e) => setFormData({ ...formData, reference_code: e.target.value })}
                    disabled={connecting || isDevMode}
                  />
                  {fieldErrors.reference_code && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.reference_code}</p>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            <div className="flex gap-3">
              <Button
                variant="primary"
                onClick={handleConnect}
                disabled={connecting || isDevMode || !formData.external_account_ref.trim()}
                className="flex-1"
              >
                {connecting ? "جاري الربط..." : "تأكيد الربط"}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  if (!connecting) {
                    setShowConnectModal(false);
                    setSelectedPlatform(null);
                    setFormData({
                      external_account_ref: "",
                      deposit_iban: "",
                      beneficiary_name: "",
                      bank_name: "",
                      reference_code: "",
                    });
                    setFieldErrors({});
                    setError(null);
                  }
                }}
                disabled={connecting}
                className="flex-1"
              >
                إلغاء
              </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Manage Modal */}
      {showManageModal && selectedPlatform && selectedLink && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => {
            setShowManageModal(false);
            setSelectedLink(null);
            setSelectedPlatform(null);
          }}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Card className="p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">إدارة الربط</h3>
              <button
                onClick={() => {
                  setShowManageModal(false);
                  setSelectedLink(null);
                  setSelectedPlatform(null);
                }}
                className="text-slate-500 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <div className="mb-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-[#1677ff] text-white flex items-center justify-center font-bold">
                  {platformCardInitial(selectedPlatform)}
                </div>
                <div>
                  <div className="font-semibold">{platformOptionLabel(selectedPlatform)}</div>
                  <div className="text-xs text-slate-500">
                    {businessTypeLabel(selectedPlatform.business_type)}
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 border border-green-200 px-3 py-1 text-xs font-medium">
                  متصل
                </span>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium mb-2 text-right text-slate-600">
                  رقم الحساب الخارجي
                </label>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm font-mono">{selectedLink.external_account_ref || "—"}</p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-right text-slate-600">
                  تاريخ الربط
                </label>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm font-mono tabular-nums ltr text-right">{formatDateYMD(selectedLink.connected_at || "", "DD/MM/YYYY")}</p>
                </div>
              </div>
            </div>

            <Button
              variant="secondary"
              onClick={() => {
                setShowManageModal(false);
                setSelectedLink(null);
                setSelectedPlatform(null);
              }}
              className="w-full"
              disabled
              title="قريباً"
            >
              فصل الربط
            </Button>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
