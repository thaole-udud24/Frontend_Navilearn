import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowRight, ArrowUpRight, type LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  CARD_TONE_STYLE,
  CardArtwork,
  type ArtworkVariant,
  type CardTone,
} from '@/components/CardArtwork';

export type StatTone = 'blue' | 'peach' | 'mint' | 'blush' | 'lavender' | 'amber' | 'teal';

const STAT_TO_CARD_TONE: Record<StatTone, CardTone> = {
  blue: 'overview',
  teal: 'learning',
  mint: 'achievement',
  lavender: 'knowledge',
  amber: 'warning',
  peach: 'danger',
  blush: 'danger',
};

const DEFAULT_ARTWORK: Record<StatTone, ArtworkVariant> = {
  blue: 'trend',
  teal: 'graduation',
  mint: 'medal',
  lavender: 'books',
  amber: 'lightbulb',
  peach: 'target',
  blush: 'shield',
};

const TONE_ICON_BADGE: Record<StatTone, string> = {
  blue: 'bg-gradient-to-br from-[#3D78C8] to-[#5EA2EE] text-white shadow-[0_4px_12px_rgba(78,136,217,0.32)]',
  teal: 'bg-gradient-to-br from-[#2389A8] to-[#48BBD0] text-white shadow-[0_4px_12px_rgba(72,187,208,0.32)]',
  mint: 'bg-gradient-to-br from-[#238A68] to-[#3CC094] text-white shadow-[0_4px_12px_rgba(41,155,117,0.30)]',
  lavender: 'bg-gradient-to-br from-[#5863C4] to-[#7D85D8] text-white shadow-[0_4px_12px_rgba(119,127,206,0.32)]',
  amber: 'bg-gradient-to-br from-[#CF8726] to-[#EAA944] text-white shadow-[0_4px_12px_rgba(217,149,54,0.32)]',
  peach: 'bg-gradient-to-br from-[#CC5B63] to-[#E67E84] text-white shadow-[0_4px_12px_rgba(217,108,114,0.32)]',
  blush: 'bg-gradient-to-br from-[#C45466] to-[#E07685] text-white shadow-[0_4px_12px_rgba(217,108,114,0.32)]',
};

const TREND_CLASS: Record<'up' | 'down', string> = {
  up: 'text-[var(--mint-foreground)] dark:text-[var(--status-success)]',
  down: 'text-[var(--blush-foreground)] dark:text-[var(--status-danger)]',
};

function useCountUp(value: number, reduced: boolean) {
  const [display, setDisplay] = useState(reduced ? value : 0);
  const start = useRef<number | null>(null);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    start.current = null;
    let raf = 0;
    const duration = 600;
    const step = (ts: number) => {
      if (start.current === null) start.current = ts;
      const progress = Math.min((ts - start.current) / duration, 1);
      setDisplay(progress >= 1 ? value : Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  return display;
}

function Sparkline({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const points = data
    .map((v, i) => `${(i / (data.length - 1)) * 100},${100 - ((v - min) / range) * 100}`)
    .join(' ');
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="relative z-10 mt-2 h-8 w-full">
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        className="text-primary/70"
      />
    </svg>
  );
}

interface StatCardProps {
  icon?: LucideIcon;
  iconSrc?: string;
  label: string;
  value: number;
  suffix?: string;
  iconClassName?: string;
  sparkline?: number[];
  className?: string;
  tone?: StatTone;
  artwork?: ArtworkVariant;
  trend?: { direction: 'up' | 'down'; label: string };
  onViewMore?: () => void;
}

export function StatCard({
  icon: Icon,
  iconSrc,
  label,
  value,
  suffix,
  iconClassName,
  sparkline,
  className,
  tone = 'blue',
  artwork,
  trend,
  onViewMore,
}: StatCardProps) {
  const reduced = useReducedMotion();
  const display = useCountUp(value, !!reduced);
  const TrendIcon = trend?.direction === 'down' ? ArrowDownRight : ArrowUpRight;
  const cardTone = STAT_TO_CARD_TONE[tone];
  const resolvedArtwork = artwork ?? DEFAULT_ARTWORK[tone];

  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -2 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      style={CARD_TONE_STYLE[cardTone]}
      // BUG-11: only the small corner arrow used to be clickable — the card's body (icon, number,
      // label, the part people actually click) had no handler at all, so it looked like a dead card.
      {...(onViewMore
        ? {
            role: 'button',
            tabIndex: 0,
            onClick: onViewMore,
            onKeyDown: (e: KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onViewMore(); }
            },
          }
        : {})}
      className={cn(
        'group relative overflow-hidden rounded-card border p-4 shadow-card transition-shadow duration-200 hover:shadow-[0_14px_30px_rgba(29,53,87,0.14)] dark:hover:shadow-[0_14px_32px_rgba(4,9,18,0.52)]',
        onViewMore && 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      <CardArtwork variant={resolvedArtwork} tone={cardTone} />

      {onViewMore && (
        <span
          aria-hidden="true"
          className="absolute right-3.5 top-3.5 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-border/80 bg-card/90 text-foreground shadow-sm backdrop-blur-sm transition-transform group-hover:translate-x-0.5"
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      )}

      <div className={cn('relative z-10 flex min-w-0 items-center gap-3', onViewMore && 'pr-8')}>
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            iconSrc ? 'bg-card/90 shadow-sm' : TONE_ICON_BADGE[tone],
            !iconSrc && iconClassName,
          )}
        >
          {iconSrc ? <img src={iconSrc} alt="" className="h-6 w-6" /> : Icon && <Icon className="h-5 w-5" />}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground" title={label}>
          {label}
        </span>
      </div>

      <div className="relative z-10 mt-3 text-[28px] font-extrabold leading-tight tabular-nums text-foreground">
        {display.toLocaleString('vi-VN')}
        {suffix}
      </div>

      {trend && (
        <div
          className={cn(
            'relative z-10 mt-1.5 flex items-center gap-1 text-xs font-semibold',
            TREND_CLASS[trend.direction],
          )}
        >
          <TrendIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{trend.label}</span>
        </div>
      )}
      {sparkline && sparkline.length > 1 && <Sparkline data={sparkline} />}
    </motion.div>
  );
}
