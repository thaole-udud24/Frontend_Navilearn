import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface ArchTransitionProps {
  fill: string;
  flip?: boolean;
  className?: string;
}

/** Soft architectural arch curve separating two tonal surfaces cleanly. */
export function ArchTransition({ fill, flip = false, className = '' }: ArchTransitionProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden leading-none ${flip ? 'rotate-180' : ''} ${className}`}
    >
      <svg
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        className="h-9 w-full sm:h-12 lg:h-16"
      >
        <path d="M0,72 L0,48 Q720,-24 1440,48 L1440,72 Z" fill={fill} />
      </svg>
    </div>
  );
}

interface EditorialHeaderProps {
  index: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  dark?: boolean;
  align?: 'left' | 'center';
}

export function EditorialHeader({
  index,
  eyebrow,
  title,
  subtitle,
  dark = false,
  align = 'left',
}: EditorialHeaderProps) {
  const alignCls = align === 'center' ? 'mx-auto text-center items-center' : 'text-left items-start';
  return (
    <div className={`flex max-w-2xl flex-col gap-3 ${alignCls}`}>
      <div
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wider uppercase ${
          dark
            ? 'border-white/20 bg-white/10 text-[#eaf2ff]'
            : 'border-[var(--accent-primary)]/25 bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
        }`}
      >
        <span className="text-[var(--accent-primary)]">{index}</span>
        <span className="opacity-40">//</span>
        <span>{eyebrow}</span>
      </div>
      <h2
        className={`font-['Space_Grotesk',sans-serif] text-2xl font-bold tracking-tight sm:text-4xl sm:leading-[1.15] ${
          dark ? 'text-white' : 'text-[var(--text-primary)]'
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p className={`text-base leading-relaxed sm:text-lg ${dark ? 'text-[#c9dcf7]' : 'text-[var(--text-secondary)]'}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

interface RevealBlockProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

export function RevealBlock({ children, delay = 0, className = '' }: RevealBlockProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, clipPath: 'inset(0 0 8% 0)' }}
      whileInView={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
