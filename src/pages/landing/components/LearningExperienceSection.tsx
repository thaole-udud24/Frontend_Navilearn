import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, CheckCircle2, Circle, Flame } from 'lucide-react';
import { FadeUp, LineReveal, useResponsiveMotion } from './MotionPrimitives';
import { MOTION_EASE } from '../motionSystem';

// ============================================================================
// SECTION 05: EXPERIENCE THE LEARNING (COMPACT HEADER + BENTO MOCKUPS)
// ============================================================================

const PILLARS = [
  {
    id: 'structure',
    num: '01',
    title: 'Học có cấu trúc',
    summary: 'Lý thuyết, video lưu mốc xem và bài tập gắn theo từng khái niệm.',
  },
  {
    id: 'practice',
    num: '02',
    title: 'Luyện tập thông minh',
    summary: 'Trắc nghiệm lọc theo độ khó, Flashcard SRS 4 mức và Sổ câu sai tự động.',
  },
  {
    id: 'rhythm',
    num: '03',
    title: 'Duy trì nhịp học',
    summary: 'Theo dõi nhiệm vụ ngày, giữ chuỗi học tập và quay lại đúng điểm dừng.',
  },
] as const;

export function LearningExperienceSection() {
  const [activePillar, setActivePillar] = useState<string>('structure');
  const [activeBlock, setActiveBlock] = useState('theory');
  const [flashFlipped, setFlashFlipped] = useState(false);
  const [flashStatus, setFlashStatus] = useState('Chạm thẻ để kiểm tra công thức');

  const currentPillar = PILLARS.find((p) => p.id === activePillar) ?? PILLARS[0];
  const { reduced } = useResponsiveMotion();

  return (
    <section
      id="experience"
      className="nl-swiss-grid bg-[var(--bg-secondary)] py-14 sm:py-18 lg:py-20"
    >
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-12">
        {/* Compact Top Header + 3 Interactive Pillar Chips */}
        <div className="flex flex-col justify-between gap-6">
           <div className="max-w-xl lg:w-[36rem] lg:shrink-0">
            <FadeUp>
              <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-primary)]">
                <span className="h-px w-8 bg-[#4e88d9]" />
                <span>05 // TRẢI NGHIỆM HỌC TẬP</span>
              </div>
            </FadeUp>
            <h2 className="nl-heading mt-3 text-[clamp(24px,3.2vw,36px)] font-bold leading-[1.12] text-[var(--text-primary)]">
              <LineReveal delay={0.04}>Học vượt ra ngoài bài giảng.</LineReveal>
            </h2>
            <p className="mt-2.5 text-sm text-[var(--text-secondary)] sm:text-base lg:min-h-12">{currentPillar.summary}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {PILLARS.map((p) => {
              const active = p.id === activePillar;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePillar(p.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? 'border-[#172b4d] bg-[#172b4d] text-white shadow-sm dark:border-[#4e88d9] dark:bg-[#4e88d9]'
                      : 'border-[var(--border-primary)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[#4e88d9]/40 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className={active ? 'text-[#8fb8f5]' : 'text-[var(--accent-primary)]'}>{p.num}</span>
                  <span>{p.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Bento Grid: Lesson Player (7 cols) + Flashcard & Continuity (5 cols) */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: DESKTOP MOCKUP — LESSON PLAYER */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] shadow-md shadow-[var(--shadow-color)] lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-primary)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-primary)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#4e88d9]" />
              </div>
              <span className="hidden text-[11px] font-medium text-[var(--text-secondary)] sm:inline">
                navilearn.edu.vn / bai-hoc / dao-ham-ham-hop
              </span>
              <span className="rounded-full bg-[var(--bg-tertiary)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-primary)]">
                TRÌNH PHÁT BÀI HỌC
              </span>
            </div>

            <div className="grid flex-1 grid-cols-1 sm:grid-cols-12">
              <div className="flex flex-col justify-between border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]/80 p-4 sm:col-span-5 sm:border-b-0 sm:border-r">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-secondary)]">
                    CHẶNG 2 • BÀI 2.1
                  </div>
                  <div className="nl-heading mt-1 text-sm font-bold text-[var(--text-primary)]">Đạo hàm hàm hợp</div>

                  <div className="mt-4 space-y-1.5">
                    {[
                      { id: 'theory', label: '1. Định lý & công thức', done: true },
                      { id: 'video', label: '2. Video giảng giải (08:20)', done: true },
                      { id: 'exercise', label: '3. Bài tập vận dụng (5 câu)', done: false },
                    ].map((blk) => (
                      <button
                        key={blk.id}
                        type="button"
                        onClick={() => setActiveBlock(blk.id)}
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors duration-200 ${
                          activeBlock === blk.id
                            ? 'border-[#4e88d9]/40 bg-[var(--surface-card)] font-semibold text-[var(--text-primary)] shadow-sm'
                            : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-card)]/85'
                        }`}
                      >
                        <span className="truncate pr-2">{blk.label}</span>
                        {blk.done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 border-t border-[var(--border-primary)] pt-4">
                  <div className="flex justify-between text-[11px] font-semibold text-[var(--text-secondary)]">
                    <span>Tiến độ bài học</span>
                    <span>67%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-[var(--border-primary)]">
                    <div className="h-full w-2/3 rounded-full bg-[#4e88d9]" />
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center p-5 sm:col-span-7 sm:p-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeBlock}
                    initial={reduced ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: MOTION_EASE }}
                  >
                    {activeBlock === 'theory' && (
                  <div>
                    <span className="rounded-full bg-[var(--bg-tertiary)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                      PHẦN 01 • LÝ THUYẾT
                    </span>
                    <h4 className="nl-heading mt-2.5 text-lg font-bold text-[var(--text-primary)]">
                      Quy tắc đạo hàm hàm số hợp
                    </h4>
                    <div className="mt-3 rounded-lg border border-[#4e88d9]/25 bg-[var(--bg-secondary)] px-4 py-3 font-mono text-sm font-semibold text-[var(--text-primary)]">
                      y&apos;(x) = f&apos;(u) · u&apos;(x)
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs text-[var(--text-secondary)]">
                      <span>Khái niệm: Đạo hàm hàm hợp</span>
                      <span className="font-semibold text-[var(--accent-primary)]">Đã hoàn thành</span>
                    </div>
                  </div>
                )}

                {activeBlock === 'video' && (
                  <div>
                    <span className="rounded-full bg-[var(--bg-tertiary)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                      PHẦN 02 • VIDEO BÀI GIẢNG
                    </span>
                    <div className="mt-3 flex h-32 flex-col items-center justify-center rounded-xl bg-[#172b4d] px-4 text-center text-white dark:bg-[#202f49]">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4e88d9]">
                        <Play className="h-4 w-4 fill-white" />
                      </div>
                      <span className="mt-2 text-xs font-medium text-white/90">
                        3 bẫy thường gặp khi tính đạo hàm hàm hợp
                      </span>
                      <span className="mt-1 text-[10px] text-[#8fb8f5]">Đã xem 94% · Đạt ngưỡng</span>
                    </div>
                  </div>
                )}

                {activeBlock === 'exercise' && (
                  <div>
                    <span className="rounded-full bg-[var(--bg-tertiary)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                      PHẦN 03 • BÀI TẬP
                    </span>
                    <p className="mt-2.5 text-xs font-semibold text-[var(--text-primary)]">
                      Câu 1/5: Đạo hàm của y = sin(3x² + 1)
                    </p>
                    <div className="mt-3 space-y-2 text-xs">
                      <div className="rounded-lg border border-[#4e88d9]/50 bg-[var(--bg-tertiary)] px-3 py-2 font-semibold text-[var(--text-primary)]">
                        A. 6x · cos(3x² + 1)
                      </div>
                      <div className="rounded-lg border border-[var(--border-primary)] px-3 py-2 text-[var(--text-secondary)]">
                        B. cos(3x² + 1)
                      </div>
                    </div>
                  </div>
                )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* RIGHT: FLASHCARD SRS + CONTINUITY */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-[var(--border-primary)] pb-2.5">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent-primary)]">
                  ÔN THẺ GHI NHỚ (SRS)
                </span>
                <span className="text-[10px] font-semibold text-[var(--text-secondary)]">12 thẻ đến hạn</span>
              </div>

              <div
                onClick={() => setFlashFlipped((v) => !v)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setFlashFlipped((v) => !v);
                  }
                }}
                className="mt-3.5 cursor-pointer rounded-xl border border-[#4e88d9]/25 bg-[var(--bg-secondary)] p-4 transition-colors duration-200 hover:bg-[var(--bg-tertiary)]"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  {flashFlipped ? 'MẶT SAU (ĐÁP ÁN)' : 'MẶT TRƯỚC (CÂU HỎI)'}
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                  {flashFlipped
                    ? "(ln u)' = u' / u (với u > 0)"
                    : 'Đạo hàm của y = ln(u(x)) là gì?'}
                </p>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-1.5 text-[11px] font-bold">
                {[
                  { label: 'Quên', next: '1p', msg: 'Lặp lại sau 1 phút' },
                  { label: 'Khó', next: '10p', msg: 'Ôn lại sau 10 phút' },
                  { label: 'Nhớ', next: '1d', msg: 'Hẹn gặp lại ngày mai' },
                  { label: 'Dễ', next: '4d', msg: 'Lên lịch sau 4 ngày' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => {
                      setFlashStatus(btn.msg);
                      setFlashFlipped(false);
                    }}
                    className="rounded-lg border border-[var(--border-primary)] bg-[var(--surface-card)] py-1.5 text-center text-[var(--text-primary)] transition-colors duration-200 hover:border-[#4e88d9]/40 hover:bg-[var(--bg-tertiary)]"
                  >
                    <div>{btn.label}</div>
                    <div className="text-[9px] font-medium text-[var(--accent-primary)]">{btn.next}</div>
                  </button>
                ))}
              </div>
              <div className="mt-2 text-[11px] text-[var(--text-secondary)]">{flashStatus}</div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-primary)] bg-[#172b4d] px-5 py-4 text-white shadow-md">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#8fb8f5]">
                  TIẾP TỤC ĐÚNG ĐIỂM DỪNG
                </div>
                <div className="mt-1 text-sm font-semibold">
                  Còn <span className="text-[#8fb8f5]">3 câu sai</span> ở <em>Giới hạn vô định</em>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white">
                <Flame className="h-3.5 w-3.5 text-[#8fb8f5]" /> 9 ngày
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
