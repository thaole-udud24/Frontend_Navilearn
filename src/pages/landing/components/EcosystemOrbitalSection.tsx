import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Compass, Layers, PlayCircle, Target, Trophy } from 'lucide-react';
import { ECOSYSTEM_PILLARS } from '../landingData';
import { EditorialHeader, RevealBlock } from './SectionTransitions';

const PILLAR_ICONS = {
  goals: Target,
  journey: Compass,
  learning: PlayCircle,
  practice: Layers,
  mastery: Trophy,
} as const;

export function EcosystemOrbitalSection() {
  const [activeId, setActiveId] = useState<string>(ECOSYSTEM_PILLARS[0].id);
  const reduced = useReducedMotion();
  const active = ECOSYSTEM_PILLARS.find((p) => p.id === activeId) ?? ECOSYSTEM_PILLARS[0];
  const ActiveIcon = PILLAR_ICONS[active.id as keyof typeof PILLAR_ICONS] ?? Compass;

  return (
    <section id="ecosystem" className="relative overflow-hidden bg-[#f4f8ff] py-20 lg:py-28">
      {/* Soft geometric ring accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-16 h-80 w-80 rounded-full border border-[#4e88d9]/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 bottom-12 h-64 w-64 rounded-full bg-[#eaf2ff]/80 blur-2xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <EditorialHeader
            index="02"
            eyebrow="NAVILEARN ECOSYSTEM"
            title="Một hệ sinh thái khép kín từ Mục tiêu đến Làm chủ"
            subtitle="Năm trụ cột liên kết trực tiếp dữ liệu với nhau — mọi lần bạn làm bài, ôn thẻ hay đổi lịch đều cập nhật tức thì toàn bộ hành trình."
          />
        </RevealBlock>

        <div className="mt-12 grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Interactive Orbital Selector */}
          <RevealBlock className="lg:col-span-5">
            <div className="relative flex flex-col gap-3">
              {ECOSYSTEM_PILLARS.map((pillar) => {
                const isSelected = pillar.id === active.id;
                const Icon = PILLAR_ICONS[pillar.id as keyof typeof PILLAR_ICONS] ?? Compass;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setActiveId(pillar.id)}
                    className={`group relative flex items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-200 ${
                      isSelected
                        ? 'border-[#4e88d9] bg-white shadow-[0_14px_32px_rgba(78,136,217,0.16)]'
                        : 'border-[#dce8fb] bg-white/65 hover:border-[#8fb8f5] hover:bg-white'
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        isSelected
                          ? 'bg-[#4e88d9] text-white'
                          : 'bg-[#eaf2ff] text-[#4e88d9] group-hover:bg-[#dcebff]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold tracking-wider text-[#4e88d9]">{pillar.index}</span>
                        <span className="font-['Space_Grotesk',sans-serif] text-base font-bold text-[#172b4d]">
                          {pillar.name}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#4c6188]">{pillar.headline}</p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        isSelected ? 'bg-[#eaf2ff] text-[#4e88d9]' : 'bg-[#f4f8ff] text-[#6b7a99]'
                      }`}
                    >
                      {pillar.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </RevealBlock>

          {/* Right: Live Orbital Blueprint Panel */}
          <RevealBlock delay={0.1} className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-[28px] border border-[#dce8fb] bg-white p-6 shadow-[0_24px_60px_rgba(23,43,77,0.09)] sm:p-10">
              {/* Architectural orbital background inside card */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-dashed border-[#4e88d9]/25"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -top-6 h-44 w-44 rounded-full bg-[#eaf2ff]"
              />

              <motion.div
                key={active.id}
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="relative"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4e88d9] to-[#172b4d] text-white shadow-[0_10px_24px_rgba(78,136,217,0.3)]">
                      <ActiveIcon className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="text-xs font-bold tracking-widest text-[#4e88d9] uppercase">
                        TRỤ CỘT {active.index} · {active.name}
                      </p>
                      <h3 className="font-['Space_Grotesk',sans-serif] text-xl font-bold text-[#172b4d] sm:text-2xl">
                        {active.headline}
                      </h3>
                    </div>
                  </div>
                </div>

                <p className="mt-5 text-base leading-relaxed text-[#4c6188]">{active.description}</p>

                <div className="mt-7 grid gap-3 sm:grid-cols-3">
                  {active.highlights.map((item) => (
                    <div
                      key={item}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[#e3ecfb] bg-[#f7f9fc] p-4"
                    >
                      <CheckCircle2 className="h-5 w-5 text-[#4e88d9]" />
                      <p className="text-sm font-medium leading-snug text-[#172b4d]">{item}</p>
                    </div>
                  ))}
                </div>

                {/* Connected loop visual */}
                <div className="mt-7 flex flex-wrap items-center gap-2 border-t border-[#e3ecfb] pt-5 text-xs text-[#6b7a99]">
                  <span className="font-semibold text-[#172b4d]">Chu trình khép kín:</span>
                  {ECOSYSTEM_PILLARS.map((p, idx) => (
                    <span key={p.id} className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveId(p.id)}
                        className={`rounded-full px-2.5 py-1 font-medium transition ${
                          p.id === active.id
                            ? 'bg-[#172b4d] text-white'
                            : 'bg-[#f4f8ff] text-[#4c6188] hover:bg-[#eaf2ff]'
                        }`}
                      >
                        {p.name}
                      </button>
                      {idx < ECOSYSTEM_PILLARS.length - 1 && <span className="text-[#8fb8f5]">→</span>}
                    </span>
                  ))}
                </div>
              </motion.div>
            </div>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
