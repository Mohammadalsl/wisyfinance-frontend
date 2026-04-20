import EntityStaffDetailFrame from "@/app/backoffice/_components/EntityStaffDetailFrame";

export default async function BackofficePartnerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <EntityStaffDetailFrame
      entityType="partner"
      entityId={id}
      heading="شريك — ملف الموظفين"
      apiHint="اربط هذه الصفحة بـ GET /api/v1/backoffice/partners/… عند توفر بيانات الشريك للعمليات."
    />
  );
}
