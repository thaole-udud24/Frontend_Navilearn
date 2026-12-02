import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Flame, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MASTERY_DEMOS } from '../landingData';
import { EditorialHeader, RevealBlock } from './SectionTransitions';
import { PATHS } from '@/routes/paths';

export function MasteryShowcaseSection() {
  const [subjectId, setSubjectId] = useState(MASTERY_DEMOS[0].id);
  const reduced = useReducedMotion();
  const current = MASTERY_DEMOS.find((s) => s.id === subjectId) ?? MASTERY_DEMOS[0];

  return (
    <section id="mastery" className="relative overflow-hidden bg-[#172b4d] py-20 text-white lg:py-28">
      {/* Soft geometric glow & orbital arcs on deep navy */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-28 top-10 h-96 w-96 rounded-full bg-[#4e88d9]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-8 h-80 w-80 rounded-full border border-white/10"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <RevealBlock>
            <EditorialHeader
              index="05"
              eyebrow="PROGRESS & MASTERY"
              title="Nhìn thấy độ làm chủ thật sự — không học theo cảm tính"
              subtitle="Theo dõi mức độ thành thạo theo 4 tầng, giữ chuỗi Learning Streak mỗi ngày và nhận đúng một gợi ý Next Best Action có tác động lớn nhất."
              dark
            />
          </RevealBlock>

          {/* Subject switcher pills */}
          <RevealBlock delay={0.08}>
            <div className="flex flex-wrap gap-2">
              {MASTERY_DEMOS.map((sub) => {
                const active = sub.id === current.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSubjectId(sub.id)}
                    className={`rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'border-[#8fb8f5] bg-[#4e88d9] text-white shadow-[0_8px_20px_rgba(78,136,217,0.4)]'
                        : 'border-white/15 bg-white/5 text-[#c9dcf7] hover:bg-white/10'
                    }`}
                  >
                    {sub.name}
                  </button>
                );
              })}
            </div>
          </RevealBlock>
        </div>

        <RevealBlock delay={0.12} className="mt-12 grid gap-6 lg:grid-cols-12">
          {/* Left: Readiness + Streak + 4 Mastery Tiers */}
          <div className="rounded-[28px] border border-white/15 bg-white/[0.06] p-6 backdrop-blur-md sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#8fb8f5] uppercase">ĐỘ SẴN SÀNG THI</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-['Space_Grotesk',sans-serif] text-4xl font-bold tabular-nums text-white sm:text-5xl">
                    {current.readiness}%
                  </span>
                  <span className="text-sm text-[#c9dcf7]">{current.name}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[#f5a477]/35 bg-[#f5a477]/15 px-4 py-3">
                <Flame className="h-6 w-6 text-[#f5a477]" />
                <div>
                  <p className="text-xs text-[#fde8b8]">Learning Streak</p>
                  <p className="font-['Space_Grotesk',sans-serif] text-lg font-bold text-white">
                    {current.streakDays} ngày liên tiếp
                  </p>
                </div>
              </div>
            </div>

            {/* 4-tier Mastery Distribution */}
            <div className="mt-6 flex flex-col gap-4">
              <p className="text-xs font-bold tracking-wider text-[#c9dcf7] uppercase">
                Phân bổ 4 tầng làm chủ khái niệm
              </p>
              {current.tiers.map((tier) => (
                <div key={tier.label} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-white">{tier.label}</span>
                    <span className="tabular-nums text-[#c9dcf7]">
                      {tier.count} khái niệm ({tier.pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={reduced ? false : { width: 0 }}
                      animate={{ width: `${tier.pct}%` }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      style={{ backgroundColor: tier.color }}
                      className="h-full rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Next Best Action Spotlight */}
          <div className="flex flex-col justify-between rounded-[28px] border border-[#8fb8f5]/35 bg-gradient-to-br from-[#233d6b] to-[#172b4d] p-6 shadow-[0_24px_60px_rgba(7,15,31,0.45)] sm:p-8 lg:col-span-5">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#4e88d9]/25 px-3 py-1 text-xs font-bold tracking-wider text-[#8fb8f5] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                NEXT BEST ACTION
              </span>
              <h3 className="mt-5 font-['Space_Grotesk',sans-serif] text-2xl font-bold leading-snug text-white">
                {current.nbaTitle}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#c9dcf7] sm:text-base">{current.nbaReason}</p>
            </div>

            <div className="mt-8 flex flex-col gap-4 border-t border-white/10 pt-6">
              <div className="flex items-center justify-between text-xs text-[#a9c9f5]">
                <span>Ưu tiên theo: Hạn thi · Mastery · Câu sai</span>
                <span className="font-semibold text-[#52c99a]">Đề xuất hôm nay</span>
              </div>
              <Link
                to={PATHS.login}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4e88d9] px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(78,136,217,0.35)] transition hover:bg-[#3b74c4]"
              >
                {current.nbaAction}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
