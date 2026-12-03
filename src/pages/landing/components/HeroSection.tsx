import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { KnowledgeUniverse } from './KnowledgeUniverse';
import { useAuthNavigate } from '../hooks/useAuthNavigate';
import { FadeUp, LineReveal, SectionSeam, StaggerGrid, StaggerItem } from './MotionPrimitives';

// ============================================================================
// SECTION 01: HERO & CẦU NỐI 4 CẤP KIẾN THỨC NẰM ĐÈ 50/50
// ============================================================================

export function HeroSection({ onJumpToEcosystem }: { onJumpToEcosystem: (id: string) => void }) {
  const goToAuth = useAuthNavigate();
  const [selectedConcept, setSelectedConcept] = useState('goals');

  const tiers = [
    { step: '01', name: 'Môn học', desc: 'Môn học chuẩn & riêng' },
    { step: '02', name: 'Chương', desc: 'Phân chương hệ thống' },
    { step: '03', name: 'Chủ đề', desc: 'Chủ đề trọng tâm' },
    { step: '04', name: 'Khái niệm', desc: 'Đơn vị đo mức độ làm chủ' },
  ];

  return (
    <div id="top" className="relative">
      {/* PHẦN HERO NỀN LƯỚI SOFT BLUE TECH — 1 BÊN CHỮ, 1 BÊN HÌNH 3D */}
      <section className="nl-hero-atmosphere nl-swiss-grid-hero relative overflow-hidden pb-10 pt-8 sm:pb-14 sm:pt-10 lg:pb-16 lg:pt-12">
        {/* Subtle blue intersection accents aligned to the grid */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="nl-grid-node-pulse absolute left-[144px] top-[72px] h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent-primary)]/60" />
          <span
            className="nl-grid-node-pulse absolute left-[504px] top-[216px] hidden h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent-primary)]/50 md:block"
            style={{ animationDelay: '2s' }}
          />
          <span
            className="nl-grid-node-pulse absolute right-[216px] top-[144px] hidden h-1.5 w-1.5 -translate-y-1/2 translate-x-1/2 rounded-full bg-[var(--accent-primary)]/60 lg:block"
            style={{ animationDelay: '4s' }}
          />
        </div>
        <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-4">
            <div className="relative z-20 md:col-span-7">
              <h1 className="nl-heading text-[clamp(30px,5vw,50px)] font-bold leading-[1.12] text-[var(--text-primary)]">
                <LineReveal immediate delay={0.02}>Tri thức của bạn.</LineReveal>
                <LineReveal immediate delay={0.11} className="nl-keyword-shimmer">
                  Hướng đi của bạn.
                </LineReveal>
                <LineReveal immediate delay={0.2}>Hành trình của bạn.</LineReveal>
              </h1>

              <div className="mt-7 grid grid-cols-1 gap-6 border-l-2 border-[var(--accent-primary)] pl-5 sm:max-w-xl sm:pl-6 md:ml-5 lg:ml-9">
                <FadeUp immediate delay={0.26}>
                  <p className="text-base leading-relaxed text-[var(--text-body)] sm:text-lg">
                    Không gian học tập thông minh giúp bạn đặt mục tiêu, xây dựng lộ trình học tập cá nhân hoá và biến kiến thức thành năng lực thực sự.
                  </p>
                </FadeUp>

                <FadeUp immediate delay={0.34}>
                  <div className="flex flex-wrap items-center gap-3.5 pt-1">
                    <button
                      type="button"
                      onClick={() => goToAuth('register')}
                      className="group inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#4e88d9] to-[#3b74c8] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(78,136,217,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_12px_26px_rgba(78,136,217,0.34)] active:scale-[0.98]"
                    >
                      <span>Bắt đầu hành trình</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </button>

                    <a
                      href="#ecosystem"
                      className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-card)]/85 px-6 py-3.5 text-sm font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-hover)] hover:bg-[var(--surface-card-hover)] hover:text-[var(--accent-primary)] hover:shadow-md active:scale-[0.98]"
                    >
                      <span>Khám phá NaviLearn</span>
                    </a>
                  </div>
                </FadeUp>
              </div>
            </div>

            <FadeUp immediate delay={0.18} className="relative z-10 md:col-span-5">
              {/* Subtle soft-blue atmospheric glow behind 3D universe in both Light & Dark modes */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(184,213,245,0.34)_0%,rgba(184,213,245,0.08)_52%,transparent_75%)] dark:bg-[radial-gradient(circle,rgba(97,152,216,0.16)_0%,rgba(97,152,216,0.04)_52%,transparent_75%)]"
              />
              <KnowledgeUniverse
                activeConcept={selectedConcept}
                onSelectConcept={(id) => {
                  setSelectedConcept(id);
                  if (onJumpToEcosystem) onJumpToEcosystem(id);
                }}
              />
            </FadeUp>
          </div>
        </div>
      </section>

      {/* DẢI 4 CẤP KIẾN THỨC NẰM ĐÈ 50/50 TRÊN ĐƯỜNG GHÉP PUZZLE GIỮA HERO (TRÊN) VÀ PROBLEM SECTION (DƯỚI) */}
      <div
        aria-label="Cấu trúc 4 cấp tri thức"
        className="relative z-30"
      >
        <div className="nl-swiss-grid-hero pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-[var(--bg-hero)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[var(--bg-deep)]" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-[1] -translate-y-1/2">
          <SectionSeam from="hero" to="deep" variant="left-tab" />
        </div>

        <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-8">
          <StaggerGrid className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:gap-4">
            {tiers.map((tier) => (
              <StaggerItem key={tier.step}>
                <div className="group h-full rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] px-5 py-5 shadow-[0_10px_28px_var(--shadow-color)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--border-hover)] hover:bg-[var(--surface-card-hover)] sm:px-6 sm:py-6">
                  <div className="flex items-center justify-between">
                    <span className="nl-heading text-xs font-bold tracking-widest text-[var(--accent-primary)]">
                      {tier.step}
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-secondary)]/70 transition-transform duration-200 group-hover:scale-125 group-hover:bg-[var(--accent-primary)]" />
                  </div>
                  <div className="nl-heading mt-2 text-lg font-bold text-[var(--text-primary)]">{tier.name}</div>
                  <div className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{tier.desc}</div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </div>
    </div>
  );
}
