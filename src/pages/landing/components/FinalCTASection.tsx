import { ArrowRight } from 'lucide-react';
import { Portal3DCanvas } from './Portal3DCanvas';
import { useAuthNavigate } from '../hooks/useAuthNavigate';
import { FadeUp, LineReveal } from './MotionPrimitives';

// ============================================================================
// SECTION 07: FINAL CTA (1 BÊN CHỮ / 1 BÊN 3D PORTAL)
// ============================================================================

export function FinalCTASection() {
  const goToAuth = useAuthNavigate();
  return (
    <section className="nl-swiss-grid relative overflow-hidden border-b border-[#172b4d]/8 bg-[#f7f9fc] py-14 sm:py-20">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <FadeUp>
              <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[#4e88d9]">
                <span className="h-px w-8 bg-[#4e88d9]" />
                <span>07 // BẮT ĐẦU NGAY</span>
              </div>
            </FadeUp>

            <h2 className="nl-heading mt-4 text-[clamp(28px,4vw,48px)] font-bold leading-[1.1] text-[#172b4d]">
              <LineReveal delay={0.04}>Chương tiếp theo của bạn</LineReveal>
              <LineReveal delay={0.12} className="nl-keyword-shimmer">
                bắt đầu từ đây.
              </LineReveal>
            </h2>

            <FadeUp delay={0.2}>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#172b4d]/75 sm:text-lg">
                Bạn không cần biết hết mọi thứ ngay hôm nay. Bạn chỉ cần biết bước tiếp theo của mình.
              </p>
            </FadeUp>

            <FadeUp delay={0.28}>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => goToAuth('register')}
                  className="group inline-flex items-center gap-3 rounded-xl bg-[#4e88d9] px-7 py-4 text-sm font-semibold text-white shadow-md shadow-[#4e88d9]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3c74c4] hover:shadow-lg active:scale-[0.98]"
                >
                  <span>Bắt đầu hành trình học tập</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>
            </FadeUp>
          </div>

          <FadeUp delay={0.16} className="md:col-span-5">
            <Portal3DCanvas />
          </FadeUp>
        </div>
      </div>
    </section>
  );
}
