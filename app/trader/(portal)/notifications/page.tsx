"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";
import { getTraderToken } from "@/app/trader/_lib/auth";
import { authenticatedFetch } from "@/app/trader/_lib/http";
import { formatDateYMD, formatInt, formatNumber } from "@/app/_lib/format";
import { useTraderPortalSession } from "@/app/trader/(portal)/_lib/TraderPortalContext";

type Notification = {
  id: string;
  type: "INSTALLMENT" | "SECURITY" | "APPROVAL" | "FUNDING_OFFER" | "OTHER";
  title: string;
  body: string;
  created_at: string;
  read: boolean;
};

const mockNotifications: Notification[] = [
  {
    id: "n1",
    type: "INSTALLMENT",
    title: "تذكير بالقسط",
    body: "موعد سداد القسط خلال 3 أيام.",
    created_at: "2025-10-17T10:00:00Z",
    read: false,
  },
  {
    id: "n2",
    type: "SECURITY",
    title: "تسجيل دخول جديد",
    body: "تم تسجيل دخول من جهاز جديد.",
    created_at: "2025-10-16T21:30:00Z",
    read: true,
  },
  {
    id: "n3",
    type: "APPROVAL",
    title: "تمت الموافقة",
    body: "تمت الموافقة على طلب التمويل REF-001.",
    created_at: "2025-10-15T14:20:00Z",
    read: false,
  },
  {
    id: "n4",
    type: "FUNDING_OFFER",
    title: "عرض تمويل جديد",
    body: "عرض تمويل خاص متاح الآن.",
    created_at: "2025-10-14T09:15:00Z",
    read: true,
  },
  {
    id: "n5",
    type: "INSTALLMENT",
    title: "قسط مستحق",
    body: "يوجد قسط مستحق للدفع.",
    created_at: "2025-10-13T08:00:00Z",
    read: false,
  },
  {
    id: "n6",
    type: "SECURITY",
    title: "تغيير كلمة المرور",
    body: "تم تغيير كلمة المرور بنجاح.",
    created_at: "2025-10-12T15:45:00Z",
    read: true,
  },
  {
    id: "n7",
    type: "APPROVAL",
    title: "تم صرف التمويل",
    body: "تم صرف مبلغ 10,000 ر.س إلى حسابك.",
    created_at: "2025-10-11T11:20:00Z",
    read: false,
  },
  {
    id: "n8",
    type: "OTHER",
    title: "إشعار عام",
    body: "مرحباً بك في منصة ويسي فاينانس للتمويل.",
    created_at: "2025-10-10T09:00:00Z",
    read: true,
  },
];

function getNotificationTypeLabel(type: Notification["type"]): string {
  const labels: Record<string, string> = {
    INSTALLMENT: "قسط مستحق",
    SECURITY: "تنبيه أمني",
    APPROVAL: "تمت الموافقة",
    FUNDING_OFFER: "عرض تمويل",
    OTHER: "إشعار",
  };
  return labels[type] || "إشعار";
}

function getNotificationTypeColor(type: Notification["type"]): string {
  const colors: Record<string, string> = {
    INSTALLMENT: "bg-amber-100 text-amber-800 border-amber-200",
    SECURITY: "bg-red-100 text-red-800 border-red-200",
    APPROVAL: "bg-green-100 text-green-800 border-green-200",
    FUNDING_OFFER: "bg-blue-100 text-blue-800 border-blue-200",
    OTHER: "bg-slate-100 text-slate-800 border-slate-200",
  };
  return colors[type] || colors.OTHER;
}

export default function TraderNotificationsPage() {
  const { hasRealToken } = useTraderPortalSession();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isDevMode, setIsDevMode] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    if (!hasRealToken) {
      setIsDevMode(true);
      const stored =
        typeof window !== "undefined" ? localStorage.getItem("trader_notifications") : null;
      if (stored) {
        try {
          setNotifications(JSON.parse(stored));
        } catch {
          setNotifications(mockNotifications);
        }
      } else {
        setNotifications(mockNotifications);
      }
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
    loadNotifications(t);
  }, [router, hasRealToken]);

  // Persist notifications to localStorage in dev mode
  useEffect(() => {
    if (isDevMode && typeof window !== "undefined") {
      localStorage.setItem("trader_notifications", JSON.stringify(notifications));
    }
  }, [notifications, isDevMode]);

  async function loadNotifications(t: string) {
    try {
      setLoading(true);
      const data = await authenticatedFetch("/api/v1/trader/notifications/", t);
      const rows = Array.isArray(data) ? data : [];
      setNotifications(
        rows.map((row: any) => ({
          id: String(row.id ?? ""),
          type: row.type || "OTHER",
          title: row.title || row.subject || "إشعار",
          body: row.body || row.message || "",
          created_at: row.created_at || row.createdAt || "",
          read: Boolean(row.read ?? row.is_read),
        }))
      );
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkAllAsRead() {
    if (isDevMode) {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      return;
    }
    if (!token) return;
    try {
      await authenticatedFetch("/api/v1/trader/notifications/mark-read/", token, {
        method: "POST",
        body: JSON.stringify({}),
      });
      await loadNotifications(token);
    } catch {
      /* ignore */
    }
  }

  function handleMarkAsRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }

  const filteredNotifications = notifications.filter((n) => {
    if (filter === "unread") return !n.read;
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (loading && !isDevMode) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-600">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800">
      <Container className="py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 text-slate-800">التنبيهات</h1>
          <p className="text-slate-600">عرض جميع التنبيهات والإشعارات</p>
        </div>

        {/* Filters */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter("all")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                filter === "all"
                  ? "bg-[#1677ff] text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              الكل
            </button>
            <button
              onClick={() => setFilter("unread")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                filter === "unread"
                  ? "bg-[#1677ff] text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              غير مقروءة {unreadCount > 0 && `(${formatInt(unreadCount)})`}
            </button>
          </div>

          {unreadCount > 0 && (
            <Button variant="secondary" onClick={() => void handleMarkAllAsRead()} className="text-sm">
              وضع الكل كمقروء
            </Button>
          )}
        </div>

        {/* Notifications List */}
        {filteredNotifications.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-slate-600 text-lg">لا توجد إشعارات</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                onClick={() => handleMarkAsRead(notification.id)}
                className="cursor-pointer"
              >
                <Card
                  className={`p-5 transition-colors ${
                    !notification.read ? "bg-blue-50/50 border-blue-200" : ""
                  }`}
                >
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium border ${getNotificationTypeColor(
                          notification.type
                        )}`}
                      >
                        {getNotificationTypeLabel(notification.type)}
                      </span>
                      {!notification.read && (
                        <span className="w-2 h-2 bg-[#1677ff] rounded-full"></span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold mb-1 text-slate-800">{notification.title}</h3>
                    <p className="text-sm text-slate-600 mb-2">{notification.body}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateYMD(notification.created_at, "DD/MM/YYYY")}
                    </p>
                  </div>
                </div>
                </Card>
              </div>
            ))}
          </div>
        )}
      </Container>
    </div>
  );
}
