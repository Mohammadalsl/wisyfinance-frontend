import Link from "next/link";
import Card from "@/app/_components/ui/Card";

const cards = [
  {
    title: "إرسال تواصل",
    desc: "إشعارات داخلية، بريد، SMS — مع نسبة للموظف.",
    href: "/backoffice/communications/send",
    tone: "border-l-4 border-l-[#1677ff]",
  },
  {
    title: "سجل الرسائل",
    desc: "المستلم، القناة، الحالة، مَن أرسل.",
    href: "/backoffice/communications/history",
    tone: "border-l-4 border-l-slate-400",
  },
  {
    title: "تدقيق النشاط",
    desc: "من فعل ماذا وعلى أي كيان.",
    href: "/backoffice/audit",
    tone: "border-l-4 border-l-violet-500",
  },
  {
    title: "Email Studio",
    desc: "قوالب البريد وتتبع التسليم.",
    href: "/backoffice/emails/templates",
    tone: "border-l-4 border-l-sky-500",
  },
];

export default function BackofficeDashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">لوحة التحكم</h1>
        <p className="mt-1 text-sm text-slate-600">
          مركز عمليات WisyFinance — واجهة موحّدة للتواصل، التدقيق، والبريد.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "إجراءات سريعة", value: "4", hint: "من الشريط الجانبي" },
          { label: "التواصل", value: "—", hint: "بعد ربط الـ API" },
          { label: "التنبيهات", value: "—", hint: "مؤشرات لاحقة" },
          { label: "التدقيق", value: "—", hint: "سجل موحّد" },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{k.label}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{k.value}</p>
            <p className="mt-1 text-xs text-slate-500">{k.hint}</p>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          الوحدات
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {cards.map((c) => (
            <Link key={c.href} href={c.href}>
              <Card className={`h-full p-5 transition hover:shadow-md ${c.tone}`}>
                <h3 className="font-semibold text-slate-900">{c.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{c.desc}</p>
                <span className="mt-3 inline-block text-sm font-medium text-[#1677ff]">
                  فتح ←
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      <Card className="border-dashed border-slate-200 bg-white/80 p-5 text-sm text-slate-600">
        <p className="font-medium text-slate-800">ملفات المتداولين والشركاء</p>
        <p className="mt-1">
          افتح{" "}
          <code className="rounded bg-slate-100 px-1 font-mono text-xs" dir="ltr">
            /backoffice/traders/[id]
          </code>{" "}
          أو{" "}
          <code className="rounded bg-slate-100 px-1 font-mono text-xs" dir="ltr">
            /backoffice/partners/[id]
          </code>{" "}
          لعرض آخر تواصل، الملاحظات، وسجل النشاط لهذا الكيان.
        </p>
      </Card>
    </div>
  );
}
