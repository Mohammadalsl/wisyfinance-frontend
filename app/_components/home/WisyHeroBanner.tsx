import Container from "@/app/_components/Container";
import { buttonClasses } from "@/app/_components/ui/Button";
import { copy } from "@/app/_lib/copy.ar";
import { IOS_APP_URL, isIosAppLinkConfigured } from "@/app/_lib/iosApp";
import WisyHeroIllustration from "./WisyHeroIllustration";

function PhoneGlyph({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="6" y="3" width="12" height="18" rx="2.5" />
      <path d="M10 18h4" />
    </svg>
  );
}

export default function WisyHeroBanner() {
  const h = copy.home.heroBanner;

  return (
    <section
      className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-bl from-white via-[#f0f9ff] to-[#e0f7fa]/60"
      aria-labelledby="wisy-hero-banner-title"
    >
      <div
        className="pointer-events-none absolute -start-32 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-[#1677ff]/[0.07] blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -end-24 top-0 h-[280px] w-[280px] rounded-full bg-[#22d3ee]/[0.12] blur-3xl"
        aria-hidden
      />

      <Container className="relative py-12 md:py-16 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
          <div className="space-y-5 text-center lg:text-start">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#1677ff]/20 bg-white/80 px-3 py-1 text-xs font-medium text-[#0c4a6e] shadow-sm backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22d3ee]" aria-hidden />
              {h.eyebrow}
            </p>

            <h2
              id="wisy-hero-banner-title"
              className="text-balance text-3xl font-bold leading-tight tracking-tight text-slate-900 md:text-4xl lg:text-[2.35rem]"
            >
              {h.title}
            </h2>

            <p className="mx-auto max-w-xl text-pretty text-base leading-relaxed text-slate-600 lg:mx-0">
              {h.description}
            </p>

            <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap lg:justify-start">
              {isIosAppLinkConfigured() ? (
                <a
                  href={IOS_APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses(
                    "primary",
                    "gap-2 px-6 py-3 text-base font-semibold shadow-md shadow-[#1677ff]/20 hover:shadow-lg hover:shadow-[#1677ff]/25"
                  )}
                >
                  <PhoneGlyph className="h-5 w-5 shrink-0 opacity-95" />
                  {h.primaryCta}
                </a>
              ) : null}
              <a href="#features" className={buttonClasses("secondary", "px-6 py-3 text-base")}>
                {h.secondaryCta}
              </a>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[min(100%,360px)]">
              <div
                className="absolute inset-0 -z-10 rounded-[2rem] bg-gradient-to-br from-[#1677ff]/10 to-[#22d3ee]/15 blur-sm"
                aria-hidden
              />
              <WisyHeroIllustration className="h-auto w-full drop-shadow-sm" />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
