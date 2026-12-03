import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { MOTION_DURATION, MOTION_EASE, MOTION_STAGGER, VIEWPORT_ONCE } from '../motionSystem';

export function useResponsiveMotion() {
  const reduced = Boolean(useReducedMotion());
  const [tier, setTier] = useState<'mobile' | 'tablet' | 'desktop'>(() => {
    if (typeof window === 'undefined') return 'desktop';
    if (window.innerWidth < 768) return 'mobile';
    if (window.innerWidth <= 1024) return 'tablet';
    return 'desktop';
  });

  useEffect(() => {
    const update = () => {
      if (window.innerWidth < 768) setTier('mobile');
      else if (window.innerWidth <= 1024) setTier('tablet');
      else setTier('desktop');
    };
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  const offset = reduced ? 0 : tier === 'mobile' ? 10 : tier === 'tablet' ? 16 : 22;
  const durationScale = tier === 'mobile' ? 0.8 : 1;

  return { reduced, tier, isMobile: tier === 'mobile', offset, durationScale };
}

interface LineRevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  immediate?: boolean;
}

/**
 * Masked line-by-line reveal for editorial headings.
 * Observes the outer static wrapper via useInView so the translated inner span
 * can never miss intersection, and supports `immediate` for above-the-fold Hero lines.
 */
export function LineReveal({ children, delay = 0, className = '', immediate = false }: LineRevealProps) {
  const { reduced, durationScale } = useResponsiveMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.05 });

  if (reduced) {
    return <span className={`block ${className}`}>{children}</span>;
  }

  const visible = immediate || inView;

  return (
    <span ref={ref} className="block overflow-hidden py-0.5">
      <motion.span
        initial={{ y: '100%', opacity: 0 }}
        animate={visible ? { y: '0%', opacity: 1 } : { y: '100%', opacity: 0 }}
        transition={{
          duration: MOTION_DURATION.text * durationScale,
          delay,
          ease: MOTION_EASE,
        }}
        className={`block ${className}`}
      >
        {children}
      </motion.span>
    </span>
  );
}

interface FadeUpProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  immediate?: boolean;
}

export function FadeUp({ children, delay = 0, className = '', immediate = false }: FadeUpProps) {
  const { reduced, offset, durationScale } = useResponsiveMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: offset }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: MOTION_DURATION.fade * durationScale,
          delay,
          ease: MOTION_EASE,
        }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: offset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{
        duration: MOTION_DURATION.fade * durationScale,
        delay,
        ease: MOTION_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerGridProps {
  children: ReactNode;
  className?: string;
}

export function StaggerGrid({ children, className = '' }: StaggerGridProps) {
  const { reduced } = useResponsiveMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_ONCE}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: MOTION_STAGGER.card },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }: { children: ReactNode; className?: string }) {
  const { reduced, offset, durationScale } = useResponsiveMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: offset },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: MOTION_DURATION.fade * durationScale,
            ease: MOTION_EASE,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  className?: string;
}

/** Smooth viewport-triggered number counter; respects reduced motion. */
export function AnimatedCounter({ value, suffix = '', className = '' }: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const { reduced } = useResponsiveMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    if (!inView) return;

    let raf = 0;
    const durationMs = MOTION_DURATION.counter * 1000;
    const start = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(value * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, reduced]);

  return (
    <span ref={ref} className={className}>
      {display}
      {suffix}
    </span>
  );
}

type SectionTone = 'hero' | 'deep' | 'grid' | 'elevated' | 'footer' | 'white';
export type PuzzleVariant = 'left-tab' | 'dual-stagger' | 'right-tab' | 'triple-wave' | 'soft-dip';

interface SectionSeamProps {
  from: SectionTone;
  to: SectionTone;
  variant?: PuzzleVariant;
}

const TONE_BG: Record<SectionTone, string> = {
  hero: 'var(--bg-hero, #f6f9fe)',
  deep: 'var(--bg-deep, #ffffff)',
  white: 'var(--bg-deep, #ffffff)',
  grid: 'var(--bg-secondary, #f2f6fc)',
  elevated: 'var(--bg-elevated, #edf3fc)',
  footer: 'var(--bg-footer, #f7f9fc)',
};

// Generates an authentic jigsaw puzzle knob (down) or socket (up) along baseline y = 32
function jigsawTab(cx: number, dir: 'down' | 'up'): string {
  const s = dir === 'down' ? 1 : -1;
  return [
    `L ${cx - 24},32`,
    `C ${cx - 11},32 ${cx - 8},${32 + 6 * s} ${cx - 12},${32 + 11 * s}`,
    `C ${cx - 18},${32 + 17 * s} ${cx - 15},${32 + 26 * s} ${cx},${32 + 26 * s}`,
    `C ${cx + 15},${32 + 26 * s} ${cx + 18},${32 + 17 * s} ${cx + 12},${32 + 11 * s}`,
    `C ${cx + 8},${32 + 6 * s} ${cx + 11},32 ${cx + 24},32`,
  ].join(' ');
}

// Staggered interlocking jigsaw curves inside viewBox 0 0 1440 64 (baseline y = 32).
// Center-zone tabs ensure mobile/tablet always show true circular puzzle knobs with preserveAspectRatio="xMidYMid slice".
const PUZZLE_CURVES: Record<PuzzleVariant, string> = {
  'left-tab': `M 0,32 ${jigsawTab(290, 'down')} ${jigsawTab(660, 'up')} ${jigsawTab(1060, 'down')} L 1440,32`,
  'dual-stagger': `M 0,32 ${jigsawTab(340, 'up')} ${jigsawTab(760, 'down')} ${jigsawTab(1140, 'up')} L 1440,32`,
  'right-tab': `M 0,32 ${jigsawTab(260, 'down')} ${jigsawTab(680, 'down')} ${jigsawTab(1080, 'up')} L 1440,32`,
  'triple-wave': `M 0,32 ${jigsawTab(320, 'up')} ${jigsawTab(640, 'down')} ${jigsawTab(960, 'up')} ${jigsawTab(1220, 'down')} L 1440,32`,
  'soft-dip': `M 0,32 ${jigsawTab(390, 'down')} ${jigsawTab(790, 'up')} ${jigsawTab(1160, 'down')} L 1440,32`,
};

/** Interlocking SVG jigsaw puzzle divider — complements adjacent section surfaces with zero gap. */
export function SectionSeam({ from, to, variant = 'left-tab' }: SectionSeamProps) {
  const { reduced } = useResponsiveMotion();
  const fromBg = TONE_BG[from];
  const toBg = TONE_BG[to];
  const curve = PUZZLE_CURVES[variant];
  const topShape = `${curve} L 1440,0 L 0,0 Z`;

  return (
    <div
      aria-hidden="true"
      className="relative w-full overflow-hidden leading-none"
      style={{ backgroundColor: toBg }}
    >
      <svg
        viewBox="0 0 1440 64"
        preserveAspectRatio="xMidYMid slice"
        className="block h-11 w-full sm:h-12 lg:h-14"
      >
        <path d={topShape} fill={fromBg} />
        <motion.path
          d={curve}
          fill="none"
          stroke="var(--section-divider)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          initial={reduced ? false : { opacity: 0.6 }}
          whileInView={reduced ? undefined : { opacity: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.45, ease: MOTION_EASE }}
        />
      </svg>
    </div>
  );
}
