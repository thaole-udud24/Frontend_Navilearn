import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { KnowledgeUniverse } from './KnowledgeUniverse';
import { useAuthNavigate } from '../hooks/useAuthNavigate';
import { FadeUp, LineReveal, StaggerGrid, StaggerItem } from './MotionPrimitives';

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
      {/* PHẦN HERO NỀN LƯỚI SWISS GRID — 1 BÊN CHỮ, 1 BÊN HÌNH 3D */}
      <section className="nl-swiss-grid relative overflow-hidden bg-[#f7f9fc] pb-14 pt-8 sm:pb-20 sm:pt-10 lg:pb-24 lg:pt-12">
        <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-4">
            <div className="relative z-20 md:col-span-7">
              <h1 className="nl-heading text-[clamp(30px,5vw,50px)] font-bold leading-[1.12] text-[#172b4d]">
                <LineReveal immediate delay={0.02}>Tri thức của bạn.</LineReveal>
                <LineReveal immediate delay={0.11} className="nl-keyword-shimmer">
                  Hướng đi của bạn.
                </LineReveal>
                <LineReveal immediate delay={0.2}>Hành trình của bạn.</LineReveal>
              </h1>

              <div className="mt-7 grid grid-cols-1 gap-6 border-l-2 border-[#4e88d9] pl-5 sm:max-w-xl sm:pl-6 md:ml-5 lg:ml-9">
                <FadeUp immediate delay={0.26}>
                  <p className="text-base leading-relaxed text-[#172b4d]/78 sm:text-lg">
                    Không gian học tập thông minh giúp bạn đặt mục tiêu, xây dựng lộ trình học tập cá nhân hoá và biến kiến thức thành năng lực thực sự.
                  </p>
                </FadeUp>

                <FadeUp immediate delay={0.34}>
                  <div className="flex flex-wrap items-center gap-3.5 pt-1">
                    <button
                      type="button"
                      onClick={() => goToAuth('register')}
                      className="group inline-flex items-center gap-2.5 rounded-xl bg-[#4e88d9] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#4e88d9]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3c74c4] hover:shadow-lg active:scale-[0.98]"
                    >
                      <span>Bắt đầu hành trình</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </button>

                    <a
                      href="#ecosystem"
                      className="inline-flex items-center gap-2 rounded-xl border border-[#172b4d]/10 bg-white px-6 py-3.5 text-sm font-semibold text-[#172b4d] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4e88d9]/30 hover:text-[#4e88d9] hover:shadow-md active:scale-[0.98]"
                    >
                      <span>Khám phá NaviLearn</span>
                    </a>
                  </div>
                </FadeUp>
              </div>
            </div>

            <FadeUp immediate delay={0.18} className="relative z-10 md:col-span-5">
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

      {/* DẢI 4 CẤP KIẾN THỨC CĂN GIỮA — 1 NỬA NẰM TRÊN NỀN LƯỚI HERO, 1 NỬA ĐÈ LÊN NỀN TRẮNG BÊN DƯỚI */}
      <div className="relative z-30">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 nl-swiss-grid border-b border-[#172b4d]/8 bg-[#f7f9fc]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-white" />

        <div className="relative mx-auto max-w-5xl px-5 sm:px-8">
          <StaggerGrid className="grid grid-cols-2 gap-3 rounded-2xl bg-transparent sm:grid-cols-4">
            {tiers.map((tier) => (
              <StaggerItem key={tier.step}>
                <div className="group h-full rounded-2xl bg-white px-5 py-5 shadow-md shadow-[#172b4d]/5 ring-1 ring-[#172b4d]/8 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:ring-[#4e88d9]/35 sm:px-6 sm:py-6">
                  <div className="flex items-center justify-between">
                    <span className="nl-heading text-xs font-bold tracking-widest text-[#4e88d9]">
                      {tier.step}
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#a9c9f5] transition-transform duration-200 group-hover:scale-125 group-hover:bg-[#4e88d9]" />
                  </div>
                  <div className="nl-heading mt-2 text-lg font-bold text-[#172b4d]">{tier.name}</div>
                  <div className="mt-1 text-xs leading-relaxed text-[#172b4d]/65">{tier.desc}</div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </div>
    </div>
  );
}
