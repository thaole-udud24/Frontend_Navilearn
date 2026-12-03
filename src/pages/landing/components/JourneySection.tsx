import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BookTemplate, Check, Clock, Sliders, Sparkles } from 'lucide-react';
import { JOURNEY_MODES, type JourneyMode } from '../landingData';
import { EditorialHeader, RevealBlock } from './SectionTransitions';

const MODE_ICONS = {
  ai: Sparkles,
  template: BookTemplate,
  manual: Sliders,
} as const;

const STATUS_STYLE = {
  done: { label: 'Xong', cls: 'bg-[#bdeedc]/70 text-[#1c7a5c] dark:bg-[#16343a] dark:text-[#6fd9e0]' },
  active: { label: 'Đang học', cls: 'bg-[#eaf2ff] text-[#4e88d9] dark:bg-[#1c2b4a] dark:text-[#70a9ee]' },
  planned: { label: 'Sắp tới', cls: 'bg-[#f1f5fb] text-[#6b7a99] dark:bg-[#202f49] dark:text-[#b3c0d3]' },
} as const;

export function JourneySection() {
  const [selected, setSelected] = useState<JourneyMode['id']>('ai');
  const reduced = useReducedMotion();
  const mode = JOURNEY_MODES.find((m) => m.id === selected) ?? JOURNEY_MODES[0];
  const ModeIcon = MODE_ICONS[mode.id];

  return (
    <section id="journey" className="relative bg-[var(--bg-deep)] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <RevealBlock>
            <EditorialHeader
              index="03"
              eyebrow="LEARNING JOURNEY"
              title="3 cách tạo lộ trình, 1 nhịp học bền vững"
              subtitle="Chọn AI tự xếp, dùng mẫu chuẩn hoặc tự thiết kế theo lịch riêng."
            />
          </RevealBlock>

          <RevealBlock delay={0.06}>
            <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-1.5">
              {JOURNEY_MODES.map((item) => {
                const active = item.id === selected;
                const Icon = MODE_ICONS[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelected(item.id)}
                    className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                      active ? 'text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={reduced ? undefined : 'journeyModePill'}
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-[#4e88d9] shadow-[0_8px_20px_rgba(78,136,217,0.28)]"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {item.id === 'ai' ? 'AI-generated' : item.id === 'template' ? 'Admin Template' : 'Manual'}
                    </span>
                  </button>
                );
              })}
            </div>
          </RevealBlock>
        </div>

        <RevealBlock delay={0.1} className="mt-10">
          <div className="rounded-[28px] border border-[var(--border-primary)] bg-gradient-to-br from-[var(--bg-secondary)] via-[var(--surface-card)] to-[var(--bg-tertiary)]/80 p-6 shadow-[0_18px_46px_var(--shadow-color)] lg:p-8">
            {/* Compact Mode Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-primary)] pb-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#172b4d] text-white dark:bg-[#4e88d9]">
                  <ModeIcon className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-['Space_Grotesk',sans-serif] text-xl font-bold text-[var(--text-primary)]">
                      {mode.name}
                    </h3>
                    <span className="rounded-full bg-[var(--bg-tertiary)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-primary)]">
                      {mode.bestFor}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">{mode.description}</p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-[var(--accent-primary)]">{mode.code}</span>
            </div>

            {/* 3-Column Connected Visual Stage Track */}
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {mode.stages.map((stage, idx) => {
                const badge = STATUS_STYLE[stage.status];
                return (
                  <motion.div
                    key={`${mode.id}-${stage.title}`}
                    initial={reduced ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.06 }}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                      stage.status === 'active'
                        ? 'border-[var(--accent-primary)] bg-[var(--surface-card)] shadow-[0_12px_28px_rgba(78,136,217,0.16)]'
                        : 'border-[var(--border-primary)] bg-[var(--surface-card)]/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold ${
                          stage.status === 'done'
                            ? 'bg-[#52c99a] text-white'
                            : stage.status === 'active'
                              ? 'bg-[#4e88d9] text-white'
                              : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {stage.status === 'done' ? <Check className="h-4 w-4" /> : `0${idx + 1}`}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>

                    <h4 className="mt-4 font-['Space_Grotesk',sans-serif] text-base font-bold leading-snug text-[var(--text-primary)]">
                      {stage.title}
                    </h4>

                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border-primary)] pt-3 text-xs text-[var(--text-secondary)]">
                      <span>{stage.note}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                        <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        {stage.duration}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
