import EntityStaffDetailFrame from "@/app/backoffice/_components/EntityStaffDetailFrame";

export default async function BackofficeTraderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <EntityStaffDetailFrame
      entityType="trader"
      entityId={id}
      heading="متداول — ملف الموظفين"
      apiHint="اربط هذه الصفحة بـ GET /api/v1/backoffice/traders/… عند توفر واجهة الملف الشخصي للتمويل."
    />
  );
}
