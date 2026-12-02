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

interface SectionSeamProps {
  from: 'grid' | 'white';
  to: 'grid' | 'white';
}

/** Soft tonal blend + hairline draw between grid (#f7f9fc) and white (#ffffff) sections. */
export function SectionSeam({ from, to }: SectionSeamProps) {
  const { reduced } = useResponsiveMotion();
  const fromBg = from === 'grid' ? '#f7f9fc' : '#ffffff';
  const toBg = to === 'grid' ? '#f7f9fc' : '#ffffff';

  return (
    <div
      aria-hidden="true"
      className="relative h-8 w-full overflow-hidden sm:h-10"
      style={{ background: `linear-gradient(to bottom, ${fromBg}, ${toBg})` }}
    >
      <motion.div
        initial={reduced ? false : { scaleX: 0, opacity: 0 }}
        whileInView={reduced ? undefined : { scaleX: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.8 }}
        transition={{ duration: 0.7, ease: MOTION_EASE }}
        className="mx-auto mt-4 h-px max-w-[1180px] origin-left bg-gradient-to-r from-transparent via-[#4e88d9]/25 to-transparent sm:mt-5"
      />
    </div>
  );
}
