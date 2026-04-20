import type { ReactNode } from "react";
import Container from "@/app/_components/Container";

type Feature = {
  title: string;
  description: string;
  icon: ReactNode;
};

function SpeedIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
      <path d="M4 14a8 8 0 1 1 16 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 14l4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="14" r="1.7" fill="currentColor" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
      <path d="M12 3l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9V6l7-3Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 12.5 11 14.5 15 10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function InstallmentIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
      <rect x="3.5" y="5" width="17" height="14" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.5 10.5h17" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 15h2.5M13.5 15H16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
      <path d="M10 8H8a4 4 0 0 0 0 8h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M14 8h2a4 4 0 0 1 0 8h-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9 12h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

const FEATURES: Feature[] = [
  {
    title: "تمويل سريع",
    description: "احصل على تمويل خلال دقائق بدون تعقيد أو إجراءات طويلة.",
    icon: <SpeedIcon />,
  },
  {
    title: "بدون فوائد",
    description: "نموذج تمويل شفاف بدون فوائد تقليدية أو رسوم خفية.",
    icon: <ShieldIcon />,
  },
  {
    title: "أقساط مرنة",
    description: "اختر خطة السداد المناسبة لك حتى 12 دفعة.",
    icon: <InstallmentIcon />,
  },
  {
    title: "ربط مباشر مع المنصات",
    description: "اربط حسابك مع منصات التداول بسهولة وابدأ فورًا.",
    icon: <LinkIcon />,
  },
];

export default function WisyFeaturesSection() {
  return (
    <section id="features" className="py-14 md:py-16 scroll-mt-24">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">ليش ويسي فاينانس؟</h2>
          <p className="mt-3 text-slate-600 leading-7">
            ويسي فاينانس يقدّم تجربة تمويل حديثة وسريعة مصممة خصيصًا للمتداولين.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:mt-10 md:grid-cols-2 xl:grid-cols-4">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_8px_22px_-14px_rgba(15,23,42,0.2)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_30px_-16px_rgba(22,119,255,0.32)]"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1677ff]/10 text-[#1677ff] ring-1 ring-[#1677ff]/15 transition-colors group-hover:bg-[#1677ff]/15">
                {feature.icon}
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{feature.description}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
