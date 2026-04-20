/**
 * Premium iPhone-style mockup with fintech in-screen UI.
 * Scale ~ iPhone Pro class (6.1"), not oversized Pro Max — compact in the hero.
 */
export default function WisyHeroIllustration({ className = "" }: { className?: string }) {
  return (
    <div className={`relative mx-auto w-full max-w-[min(100%,360px)] min-h-[min(58vw,360px)] sm:min-h-[320px] ${className}`} aria-hidden>
      {/* Background accents — soft, not heavy blur */}
      <div className="pointer-events-none absolute end-4 top-6 h-28 w-28 rounded-full bg-[#1677ff]/[0.11] blur-2xl" />
      <div className="pointer-events-none absolute start-2 bottom-16 h-32 w-32 rounded-full bg-[#22d3ee]/[0.12] blur-2xl" />

      <div className="absolute start-6 top-[22%] w-[5.5rem] rounded-2xl border border-slate-200/90 bg-white p-3 shadow-[0_12px_28px_-14px_rgba(15,23,42,0.28)]">
        <div className="mb-2 h-1.5 w-11 rounded-full bg-slate-200" />
        <div className="flex items-end gap-1.5">
          <span className="h-4 w-2 rounded-sm bg-[#22d3ee]/75" />
          <span className="h-6 w-2 rounded-sm bg-[#1677ff]/70" />
          <span className="h-3 w-2 rounded-sm bg-[#1677ff]/45" />
          <span className="ms-auto text-[10px] font-bold text-[#0369a1]">+12%</span>
        </div>
      </div>

      <div className="absolute end-0 top-[38%] w-[7.25rem] rounded-2xl border border-slate-200/90 bg-white p-3 shadow-[0_12px_28px_-14px_rgba(15,23,42,0.28)]">
        <div className="mb-2 h-1.5 w-12 rounded-full bg-slate-200" />
        <div className="flex items-center gap-2">
          <span className="inline-block h-8 w-8 rounded-full bg-[#22d3ee]/25 ring-1 ring-[#22d3ee]/20" />
          <div className="h-1.5 w-14 rounded-full bg-[#bfdbfe]" />
        </div>
      </div>

      {/* Ground shadow under device */}
      <div className="pointer-events-none absolute start-1/2 bottom-5 h-8 w-[50%] max-w-[168px] -translate-x-1/2 rounded-[100%] bg-slate-900/[0.14] blur-lg" />

      <div className="relative z-10 mx-auto flex w-full justify-center pt-3 pb-6">
        <div
          className="wisy-hero-device-float relative w-[min(62%,236px)] shrink-0"
          style={{ aspectRatio: "390 / 844" }}
        >
          {/* Metallic outer frame + soft edge highlight */}
          <div
            className="absolute inset-0 rounded-[2.7rem] bg-gradient-to-br from-slate-100 via-slate-200 to-slate-400 p-[2.5px] shadow-[0_28px_52px_-18px_rgba(15,23,42,0.44),0_12px_28px_-10px_rgba(15,23,42,0.24)]"
            style={{
              boxShadow:
                "0 36px 64px -20px rgba(15,23,42,0.48), 0 16px 32px -12px rgba(15,23,42,0.28), inset 0 1px 0 rgba(255,255,255,0.85)",
            }}
          >
            <div className="relative h-full w-full overflow-hidden rounded-[2.55rem] bg-gradient-to-br from-slate-50 via-slate-100 to-slate-300">
              <div
                className="pointer-events-none absolute inset-0 rounded-[2.55rem] opacity-90"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(255,255,255,0.55) 0%, transparent 42%, transparent 58%, rgba(255,255,255,0.12) 100%)",
                }}
              />

              <span className="absolute -start-px top-[26%] z-20 h-11 w-[3px] rounded-full bg-gradient-to-b from-slate-300 to-slate-400 shadow-sm" />
              <span className="absolute -end-px top-[22%] z-20 h-12 w-[3px] rounded-full bg-gradient-to-b from-slate-300 to-slate-400 shadow-sm" />
              <span className="absolute -end-px top-[38%] z-20 h-8 w-[3px] rounded-full bg-gradient-to-b from-slate-300 to-slate-400 shadow-sm" />

              {/* Screen stack — thin bezels */}
              <div className="absolute inset-[4px] overflow-hidden rounded-[2.2rem] bg-[#0a0f18] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
                <div className="absolute inset-0 rounded-[2.15rem] bg-gradient-to-b from-[#f8fcff] to-[#e8f4fc]" />
                <div
                  className="absolute inset-0 rounded-[2.15rem]"
                  style={{
                    boxShadow:
                      "inset 0 2px 3px rgba(255,255,255,0.75), inset 0 -24px 48px rgba(15,23,42,0.07), inset 0 0 0 1px rgba(15,23,42,0.04)",
                  }}
                />
                <div className="pointer-events-none absolute -left-8 top-10 h-32 w-48 -rotate-12 bg-gradient-to-r from-white/55 to-transparent" />

                {/*
                  Single coherent Dynamic Island — one shape only.
                  Centered with inset-x + flex (reliable); inner camera dot sits inside the same pill.
                */}
                <div className="pointer-events-none absolute inset-x-0 top-[9px] z-30 flex justify-center px-3">
                  <div
                    className="relative flex h-[26px] w-[104px] shrink-0 items-center rounded-[13px] bg-[#0b0b0d] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-1px_0_rgba(0,0,0,0.6),0_2px_8px_rgba(0,0,0,0.28)] ring-1 ring-black/50"
                    aria-hidden
                  >
                    <span className="absolute right-2.5 top-1/2 h-[6px] w-[6px] -translate-y-1/2 rounded-full bg-[#1f1f22] ring-1 ring-black/40" />
                  </div>
                </div>

                <div className="relative z-10 flex h-full flex-col px-3.5 pb-3 pt-[2.85rem]">
                  <p className="text-right text-[11px] font-medium text-slate-600">رصيدك</p>
                  <p className="mt-1 text-right text-[1.45rem] font-bold leading-none tracking-tight text-slate-900 sm:text-[1.5rem]">
                    12,450 SAR
                  </p>
                  <div className="mt-3 flex justify-end">
                    <span className="inline-flex items-center gap-1 rounded-full border border-blue-100 bg-[#dbeafe] px-3 py-1.5 text-xs font-bold text-[#1d4ed8]">
                      <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" fill="none" aria-hidden>
                        <path d="M1 7 4.1 3.9 6.2 6 9 3.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                      +3.2%
                    </span>
                  </div>

                  <div className="mt-3 rounded-2xl border border-slate-100 bg-white p-1.5 shadow-[0_10px_24px_-14px_rgba(15,23,42,0.22)]">
                    <div className="relative h-[76px] overflow-hidden rounded-xl bg-gradient-to-b from-white to-sky-50/80">
                      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#e0f2fe_1px,transparent_1px),linear-gradient(to_right,#e0f2fe_1px,transparent_1px)] bg-[size:100%_24px,28px_100%] opacity-[0.65]" />
                      <svg viewBox="0 0 150 88" className="absolute inset-0 h-full w-full" fill="none" preserveAspectRatio="none">
                        <path
                          d="M4 76 C18 70 24 72 34 64 C44 56 50 60 60 52 C70 44 76 48 86 40 C96 32 102 36 112 28 C122 20 130 24 146 14"
                          stroke="#67e8f9"
                          strokeWidth="7"
                          strokeLinecap="round"
                          opacity="0.22"
                        />
                        <path
                          d="M4 76 C18 70 24 72 34 64 C44 56 50 60 60 52 C70 44 76 48 86 40 C96 32 102 36 112 28 C122 20 130 24 146 14"
                          stroke="url(#wisy-line-grad)"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <defs>
                          <linearGradient id="wisy-line-grad" x1="0" y1="0" x2="150" y2="0">
                            <stop offset="0%" stopColor="#1677ff" />
                            <stop offset="100%" stopColor="#06b6d4" />
                          </linearGradient>
                        </defs>
                      </svg>
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-[1fr_4rem] gap-2">
                    <div className="rounded-2xl border border-slate-100 bg-white p-2.5 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.2)]">
                      <p className="text-right text-[10px] font-semibold text-slate-600">Watchlist</p>
                      <ul className="mt-2 space-y-2 text-[11px]">
                        <li className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-800">AAPL</span>
                          <span className="font-bold text-cyan-700">+2.1%</span>
                        </li>
                        <li className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-800">TSLA</span>
                          <span className="font-bold text-cyan-700">+1.8%</span>
                        </li>
                        <li className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-800">ARAMCO</span>
                          <span className="font-bold text-cyan-700">+0.9%</span>
                        </li>
                      </ul>
                    </div>
                    <div className="rounded-2xl border border-slate-100 bg-white p-2 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.2)]">
                      <div className="mb-2 h-1.5 w-7 rounded-full bg-slate-200" />
                      <div className="flex h-[50px] items-end justify-between gap-0.5 px-0.5">
                        <span className="w-2 rounded-sm bg-cyan-500/80" style={{ height: "38%" }} />
                        <span className="w-2 rounded-sm bg-[#1677ff]" style={{ height: "74%" }} />
                        <span className="w-2 rounded-sm bg-sky-400/90" style={{ height: "52%" }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Approval card — elevated, high contrast, readable */}
          <div className="absolute -end-1 top-[28%] z-40 w-[min(calc(100%+2rem),196px)] translate-x-[10%] sm:translate-x-[14%]">
            <div className="rounded-2xl border border-slate-200/95 bg-white px-3 py-2.5 shadow-[0_18px_36px_-12px_rgba(15,23,42,0.33),0_8px_16px_-8px_rgba(22,119,255,0.2)] ring-1 ring-white/80">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1677ff] text-white shadow-[0_4px_14px_-2px_rgba(22,119,255,0.55)]">
                  <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" aria-hidden>
                    <path
                      d="M5.5 10.2 8.8 13.4 14.5 6.6"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div className="min-w-0 flex-1 text-right leading-snug">
                  <p className="text-[13px] font-extrabold text-slate-900">تمت الموافقة</p>
                  <p className="mt-0.5 text-xs font-bold text-cyan-700">تمويل جاهز</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
