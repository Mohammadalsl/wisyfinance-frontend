"use client";

import Card from "@/app/_components/ui/Card";

export default function PartnerReportsPage() {
  return (
    <div className="p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">طلبات التمويل</h1>
        <p className="text-slate-600 mb-8">
          لوحة تحليلات وتقارير
        </p>

        <Card className="p-6">
          <p className="text-slate-600">
            ميزة التقارير قريباً. ستشمل:
          </p>
          <ul className="list-disc list-inside mt-4 space-y-2 text-slate-700">
            <li>عدد المتداولين الممولين</li>
            <li>إجمالي التمويل (SAR)</li>
            <li>الإيداعات المؤكدة</li>
            <li>متوسط مبلغ الإيداع</li>
            <li>سجل المعاملات</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
