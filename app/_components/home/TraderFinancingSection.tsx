import type { ReactNode } from "react";
import Container from "@/app/_components/Container";

type StepItem = {
  title: string;
  description: string;
  icon: ReactNode;
};

function LinkAccountIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
      <rect x="3.5" y="5" width="17" height="14" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 12h8M12 8v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function FundingRequestIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TradingStartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
      <path d="M4 16l4-4 3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 8h3v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const STEPS: StepItem[] = [
  {
    title: "اربط حسابك",
    description: "قم بربط حسابك مع منصة التداول بسهولة.",
    icon: <LinkAccountIcon />,
  },
  {
    title: "اطلب التمويل",
    description: "حدد المبلغ المناسب لك واختر خطة السداد.",
    icon: <FundingRequestIcon />,
  },
  {
    title: "ابدأ التداول",
    description: "يتم تحويل التمويل فورًا لتبدأ التداول.",
    icon: <TradingStartIcon />,
  },
];

export default function TraderFinancingSection() {
  return (
    <section id="trader-financing" className="py-12 md:py-14">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">تمويل المتداول</h2>
          <p className="mt-3 text-slate-600 leading-7">احصل على تمويل سريع وابدأ التداول بدون تعقيد.</p>
        </div>

        <div className="mt-8 grid gap-4 md:mt-10 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <article
              key={step.title}
              className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_10px_24px_-16px_rgba(15,23,42,0.2)]"
            >
              <span className="absolute start-4 top-4 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#1677ff]/10 px-2 text-xs font-semibold text-[#1677ff]">
                {index + 1}
              </span>
              <div className="mt-6 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1677ff]/10 text-[#1677ff] ring-1 ring-[#1677ff]/15">
                {step.icon}
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{step.description}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
