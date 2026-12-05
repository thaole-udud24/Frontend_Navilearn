import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import {
  AnimatedCounter,
  FadeUp,
  LineReveal,
  StaggerGrid,
  StaggerItem,
  useResponsiveMotion,
} from './MotionPrimitives';
import { MOTION_EASE, VIEWPORT_ONCE } from '../motionSystem';

// ============================================================================
// SECTION 06: PROGRESS THAT MEANS SOMETHING (COUNTER + PROGRESS FILL + NODES)
// ============================================================================

const DEMO_CONCEPTS = [
  {
    id: 'c1',
    name: 'Giới hạn hàm số',
    chapter: 'Chương 1',
    status: 'mastered',
    statusLabel: 'Đã nắm vững',
    evidence: '18/20 câu đúng qua 3 phiên luyện tập',
    nextAction: 'Ôn thẻ định kỳ 5 phút để duy trì trí nhớ',
  },
  {
    id: 'c2',
    name: 'Hàm số liên tục',
    chapter: 'Chương 1',
    status: 'mastered',
    statusLabel: 'Đã nắm vững',
    evidence: '14/16 câu đúng + Đạt kiểm tra cuối chặng',
    nextAction: 'Sẵn sàng cho đề thi thử tổng hợp',
  },
  {
    id: 'c3',
    name: 'Đạo hàm hàm hợp',
    chapter: 'Chương 2',
    status: 'reinforce',
    statusLabel: 'Cần củng cố',
    evidence: '6/14 câu đúng • Sai 3 câu dạng lượng giác',
    nextAction: 'Ưu tiên làm lại 3 câu sai & luyện thêm 10 câu TB',
  },
  {
    id: 'c4',
    name: 'Tích phân từng phần',
    chapter: 'Chương 3',
    status: 'pending',
    statusLabel: 'Chưa đủ bằng chứng',
    evidence: 'Mới đọc lý thuyết • Chưa làm bài kiểm chứng',
    nextAction: 'Hoàn thành nhóm bài tập cơ bản của Chương 3',
  },
];

export function MasterySection() {
  const [selectedConceptId, setSelectedConceptId] = useState('c3');
  const { reduced } = useResponsiveMotion();
  const activeConcept = DEMO_CONCEPTS.find((c) => c.id === selectedConceptId) || DEMO_CONCEPTS[2];

  const radius = 82;
  const circumference = 2 * Math.PI * radius;
  const demoMasteryPct = 74;
  const strokeDashoffset = circumference - (demoMasteryPct / 100) * circumference;

  return (
    <section id="mastery" className="bg-[var(--bg-deep)] py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--border-primary)] pb-7 md:flex-row md:items-end">
          <div>
            <FadeUp>
              <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-primary)]">
                <span className="h-px w-8 bg-[#4e88d9]" />
                <span>06 // TIẾN BỘ CÓ Ý NGHĨA</span>
              </div>
            </FadeUp>
            <h2 className="nl-heading mt-3 max-w-3xl text-[clamp(24px,3.2vw,36px)] font-bold leading-[1.15] text-[var(--text-primary)]">
              <LineReveal delay={0.04}>Tiến bộ không nằm ở việc bạn học bao nhiêu,</LineReveal>
              <LineReveal delay={0.12} className="text-[var(--accent-primary)]">
                mà ở việc bạn hiểu được bao nhiêu.
              </LineReveal>
            </h2>
          </div>

          <FadeUp delay={0.16}>
            <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3.5 py-2 text-[11px] font-medium text-[var(--text-secondary)]">
              * Dữ liệu minh họa — Chỉ số thực tế được tính từ tập bằng chứng làm bài của bạn.
            </div>
          </FadeUp>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-12">
          <FadeUp className="flex flex-col justify-between rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 shadow-sm sm:p-6 md:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-[var(--text-secondary)]">
                TỔNG QUAN MỨC ĐỘ LÀM CHỦ (MẪU)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-card)] px-2.5 py-1 text-xs font-bold text-[var(--text-primary)] shadow-sm">
                <Flame className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>
                  Chuỗi <AnimatedCounter value={9} /> ngày
                </span>
              </span>
            </div>

            <div className="my-5 flex flex-col items-center justify-center">
              <div className="relative flex items-center justify-center">
                <svg width="176" height="176" viewBox="0 0 212 212" className="-rotate-90">
                  <circle
                    cx="106"
                    cy="106"
                    r={radius}
                    fill="none"
                    stroke="#a9c9f5"
                    strokeOpacity="0.35"
                    strokeWidth="12"
                  />
                  <motion.circle
                    cx="106"
                    cy="106"
                    r={radius}
                    fill="none"
                    stroke="#4e88d9"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={reduced ? { strokeDashoffset } : { strokeDashoffset: circumference }}
                    whileInView={{ strokeDashoffset }}
                    viewport={VIEWPORT_ONCE}
                    transition={{ duration: 1.0, ease: MOTION_EASE }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent-primary)]">
                    ĐIỂM LÀM CHỦ
                  </span>
                  <AnimatedCounter
                    value={demoMasteryPct}
                    suffix="%"
                    className="nl-heading mt-0.5 text-4xl font-bold tabular-nums text-[var(--text-primary)]"
                  />
                  <span className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">Dữ liệu minh họa</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--border-primary)] pt-5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                TIẾN ĐỘ THEO CHƯƠNG
              </div>
              {[
                { ch: 'Chương 1: Giới hạn & Liên tục', pct: 88 },
                { ch: 'Chương 2: Đạo hàm & Vi phân', pct: 62 },
                { ch: 'Chương 3: Nguyên hàm & Tích phân', pct: 35 },
              ].map((row, idx) => (
                <div key={row.ch}>
                  <div className="flex justify-between text-xs font-semibold text-[var(--text-primary)]">
                    <span>{row.ch}</span>
                    <AnimatedCounter value={row.pct} suffix="%" className="tabular-nums" />
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-primary)]">
                    <motion.div
                      initial={reduced ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={VIEWPORT_ONCE}
                      transition={{ duration: 0.75, delay: 0.12 * idx, ease: MOTION_EASE }}
                      className="h-full origin-left rounded-full bg-[#4e88d9]"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </FadeUp>

          <FadeUp delay={0.1} className="flex flex-col justify-between rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-5 shadow-sm sm:p-6 md:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent-primary)]">
                  TRẠNG THÁI CÁC ĐƠN VỊ KIẾN THỨC
                </span>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[var(--text-secondary)]">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#4e88d9]" /> Đã nắm vững
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--text-primary)]" /> Cần củng cố
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#a9c9f5]" /> Chưa đủ bằng chứng
                  </span>
                </div>
              </div>

              <StaggerGrid className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {DEMO_CONCEPTS.map((c) => {
                  const isSelected = selectedConceptId === c.id;
                  return (
                    <StaggerItem key={c.id} className="h-full">
                      <button
                        type="button"
                        onClick={() => setSelectedConceptId(c.id)}
                        className={`h-full w-full rounded-xl border p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 ${
                          isSelected
                            ? 'border-[#4e88d9]/50 bg-[var(--bg-tertiary)] shadow-md'
                            : 'border-[var(--border-primary)] bg-[var(--surface-card)] hover:border-[#4e88d9]/30 hover:shadow-md'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[var(--text-secondary)]">{c.chapter}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              c.status === 'mastered'
                                ? 'bg-[#4e88d9] text-white'
                                : c.status === 'reinforce'
                                  ? 'bg-[#172b4d] text-white dark:bg-[#4e88d9]'
                                  : 'bg-[var(--bg-tertiary)] text-[var(--accent-primary)]'
                            }`}
                          >
                            {c.statusLabel}
                          </span>
                        </div>
                        <div className="nl-heading mt-2 text-base font-bold text-[var(--text-primary)]">{c.name}</div>
                        <div className="mt-1 text-xs text-[var(--text-secondary)]">{c.evidence}</div>
                      </button>
                    </StaggerItem>
                  );
                })}
              </StaggerGrid>
            </div>

            <div className="mt-6 border-t border-[var(--border-primary)] pt-5">
              <motion.div
                key={activeConcept.id}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: MOTION_EASE }}
                className="rounded-xl border-l-4 border-[#4e88d9] bg-[var(--bg-secondary)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent-primary)]">
                    ĐỀ XUẤT HÀNH ĐỘNG TIẾP THEO
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    Khái niệm: {activeConcept.name}
                  </span>
                </div>
                <p className="nl-heading mt-2 text-lg font-bold text-[var(--text-primary)]">{activeConcept.nextAction}</p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Lý do hệ thống đề xuất: {activeConcept.evidence}.
                </p>
              </motion.div>
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}
