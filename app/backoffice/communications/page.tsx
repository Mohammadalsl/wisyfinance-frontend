import Link from "next/link";
import Card from "@/app/_components/ui/Card";
import Button from "@/app/_components/ui/Button";

export default function CommunicationsHubPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">مركز التواصل</h2>
        <p className="text-slate-600">إرسال متعدد القنوات، سجل الموظفين، وتدقيق النشاط الداخلي.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <h3 className="font-semibold text-slate-900">إرسال</h3>
          <p className="mt-1 text-sm text-slate-600">استهداف متداول/شريك، فردي، مجمّع، أو بفلتر.</p>
          <Link href="/backoffice/communications/send" className="mt-4 inline-block">
            <Button className="w-full sm:w-auto">انتقل إلى إرسال</Button>
          </Link>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold text-slate-900">السجل</h3>
          <p className="mt-1 text-sm text-slate-600">من أرسل، لمن، القنوات، والحالة.</p>
          <Link href="/backoffice/communications/history" className="mt-4 inline-block">
            <Button variant="secondary" className="w-full sm:w-auto">
              عرض السجل
            </Button>
          </Link>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold text-slate-900">التدقيق</h3>
          <p className="mt-1 text-sm text-slate-600">إجراءات الموظفين على الكيانات والرسائل.</p>
          <Link href="/backoffice/audit" className="mt-4 inline-block">
            <Button variant="secondary" className="w-full sm:w-auto">
              سجل التدقيق
            </Button>
          </Link>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold text-slate-900">ملاحظات داخلية</h3>
          <p className="mt-1 text-sm text-slate-600">تدوين فريقي منفصل عن رسائل العملاء.</p>
          <Link href="/backoffice/communications/notes" className="mt-4 inline-block">
            <Button variant="secondary" className="w-full sm:w-auto">
              مركز الملاحظات
            </Button>
          </Link>
        </Card>
      </div>

      <Card className="border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
        <p className="font-medium text-slate-800">تفاصيل العملاء</p>
        <p className="mt-1">
          لعرض لوحة آخر تواصل وملاحظات:{" "}
          <code className="rounded bg-slate-100 px-1 font-mono text-xs" dir="ltr">
            /backoffice/traders/[id]
          </code>{" "}
          أو{" "}
          <code className="rounded bg-slate-100 px-1 font-mono text-xs" dir="ltr">
            /backoffice/partners/[id]
          </code>
          .
        </p>
      </Card>
    </div>
  );
}
