import { cn } from '@/lib/utils';

export type ArtworkVariant =
  | 'graduation'
  | 'books'
  | 'stationery'
  | 'medal'
  | 'lightbulb'
  | 'checklist'
  | 'flashcards'
  | 'target'
  | 'network'
  | 'trend'
  | 'shield'
  | 'document'
  | 'archive';

export type CardTone =
  | 'surface'
  | 'overview'
  | 'learning'
  | 'achievement'
  | 'progress'
  | 'knowledge'
  | 'document'
  | 'warning'
  | 'danger'
  | 'archive';

export const CARD_TONE_STYLE: Record<CardTone, { background: string; borderColor: string }> = {
  surface: { background: 'var(--card-surface-bg)', borderColor: 'var(--card-surface-border)' },
  overview: { background: 'var(--card-overview-bg)', borderColor: 'var(--card-overview-border)' },
  learning: { background: 'var(--card-learning-bg)', borderColor: 'var(--card-learning-border)' },
  achievement: { background: 'var(--card-achievement-bg)', borderColor: 'var(--card-achievement-border)' },
  progress: { background: 'var(--card-progress-bg)', borderColor: 'var(--card-progress-border)' },
  knowledge: { background: 'var(--card-knowledge-bg)', borderColor: 'var(--card-knowledge-border)' },
  document: { background: 'var(--card-document-bg)', borderColor: 'var(--card-document-border)' },
  warning: { background: 'var(--card-warning-bg)', borderColor: 'var(--card-warning-border)' },
  danger: { background: 'var(--card-danger-bg)', borderColor: 'var(--card-danger-border)' },
  archive: { background: 'var(--card-archive-bg)', borderColor: 'var(--card-archive-border)' },
};

export const CARD_ARTWORK_COLOR: Record<CardTone, string> = {
  surface: 'text-[#4E88D9] dark:text-[#8BC2FF]',
  overview: 'text-[#2D6BC4] dark:text-[#8CC4FF]',
  learning: 'text-[#1D7D94] dark:text-[#7CE5F5]',
  achievement: 'text-[#1E7E5F] dark:text-[#78EDCA]',
  progress: 'text-[#366AC2] dark:text-[#96BEFF]',
  knowledge: 'text-[#525BB8] dark:text-[#B5BCFF]',
  document: 'text-[#3E648F] dark:text-[#9BC2EC]',
  warning: 'text-[#A86A14] dark:text-[#FFD07A]',
  danger: 'text-[#B2444C] dark:text-[#FFA4AC]',
  archive: 'text-[#546A87] dark:text-[#A8BDD8]',
};

interface CardArtworkProps {
  variant: ArtworkVariant;
  tone?: CardTone;
  className?: string;
}

/**
 * Multi-layered vector SVG Academic + Geometric + Tech Artwork for NaviLearn Cards.
 * Combines subtle orbital/grid geometry with crisp domain line-art; scales opacity automatically
 * between Light Mode and Dark Mode so illustrations remain vivid on dark surfaces without obscuring text.
 */
export function CardArtwork({ variant, tone = 'overview', className }: CardArtworkProps) {
  return (
    <span aria-hidden="true" className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]">
      <span
        className={cn(
          'absolute -right-3 -top-3 block h-32 w-32 opacity-[0.20] transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:opacity-[0.30]',
          CARD_ARTWORK_COLOR[tone],
          className,
        )}
      >
        <svg viewBox="0 0 160 160" fill="none" className="h-full w-full">
        {/* Shared soft geometric backdrop: concentric orbital arcs + constellation dots */}
        <circle cx="122" cy="38" r="56" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 4" opacity="0.45" />
        <circle cx="122" cy="38" r="38" fill="currentColor" opacity="0.10" />
        <circle cx="58" cy="24" r="2.2" fill="currentColor" opacity="0.5" />
        <circle cx="142" cy="106" r="2.2" fill="currentColor" opacity="0.5" />
        <circle cx="72" cy="88" r="1.8" fill="currentColor" opacity="0.35" />

        {variant === 'graduation' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="108,28 68,46 108,64 148,46" fill="currentColor" fillOpacity="0.18" />
            <path d="M82 53v18c0 7 12 13 26 13s26-6 26-13V53" />
            <path d="M144 48v24" />
            <circle cx="144" cy="75" r="3" fill="currentColor" />
            <path d="M68 82h28M74 90h18" opacity="0.6" />
          </g>
        )}

        {variant === 'books' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M72 42c12-5 24-3 34 4 10-7 22-9 34-4v42c-12-5-24-3-34 4-10-7-22-9-34-4V42z" fill="currentColor" fillOpacity="0.16" />
            <path d="M106 46v42" />
            <path d="M80 54h16M80 63h14M116 54h16M116 63h14" opacity="0.7" />
            <rect x="66" y="94" width="68" height="10" rx="3" fill="currentColor" fillOpacity="0.12" />
          </g>
        )}

        {variant === 'stationery' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            {/* Angled ruler */}
            <g transform="rotate(-28 106 58)">
              <rect x="66" y="50" width="80" height="16" rx="3" fill="currentColor" fillOpacity="0.15" />
              <path d="M78 50v6M90 50v9M102 50v6M114 50v9M126 50v6M138 50v9" />
            </g>
            {/* Fountain pen */}
            <g transform="rotate(32 108 58)">
              <path d="M102 24h12l3 46-9 18-9-18 3-46z" fill="currentColor" fillOpacity="0.18" />
              <circle cx="108" cy="72" r="2" fill="currentColor" />
              <path d="M108 74v14" />
            </g>
          </g>
        )}

        {variant === 'medal' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M94 64l-10 30 16-8 8 12 8-28" opacity="0.75" />
            <path d="M122 64l10 30-16-8-8 12" opacity="0.75" />
            <circle cx="108" cy="48" r="22" fill="currentColor" fillOpacity="0.18" />
            <polygon points="108,35 112,44 122,45 114,51 116,60 108,55 100,60 102,51 94,45 104,44" fill="currentColor" fillOpacity="0.3" />
          </g>
        )}

        {variant === 'lightbulb' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M92 52a20 20 0 1 1 32 16c-3 3-5 7-5 11H105c0-4-2-8-5-11a20 20 0 0 1-8-16z" fill="currentColor" fillOpacity="0.18" />
            <path d="M104 85h16M106 91h12" />
            <path d="M112 18v7M142 32l-5 5M82 32l5 5M148 56h-7M76 56h7" opacity="0.7" />
          </g>
        )}

        {variant === 'checklist' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="78" y="24" width="60" height="74" rx="8" fill="currentColor" fillOpacity="0.14" />
            <path d="M94 24v-4a6 6 0 0 1 6-6h16a6 6 0 0 1 6 6v4" />
            <path d="M90 46l5 5 10-10M112 48h16" />
            <path d="M90 64l5 5 10-10M112 66h16" />
            <path d="M92 82h34" opacity="0.6" />
          </g>
        )}

        {variant === 'flashcards' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="72" y="36" width="56" height="40" rx="6" transform="rotate(-10 100 56)" opacity="0.55" />
            <rect x="84" y="30" width="58" height="42" rx="6" transform="rotate(6 113 51)" fill="currentColor" fillOpacity="0.18" />
            <path d="M96 46h32M96 56h22" />
          </g>
        )}

        {variant === 'target' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="110" cy="52" r="28" fill="currentColor" fillOpacity="0.12" />
            <circle cx="110" cy="52" r="17" />
            <circle cx="110" cy="52" r="6" fill="currentColor" />
            <path d="M132 30l12-12M136 18h8v8" />
          </g>
        )}

        {variant === 'network' && (
          <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="82" y1="42" x2="114" y2="28" opacity="0.65" />
            <line x1="114" y1="28" x2="138" y2="54" opacity="0.65" />
            <line x1="82" y1="42" x2="104" y2="68" opacity="0.65" />
            <line x1="104" y1="68" x2="138" y2="54" opacity="0.65" />
            <line x1="104" y1="68" x2="124" y2="94" opacity="0.65" />
            <circle cx="82" cy="42" r="6" fill="currentColor" fillOpacity="0.3" />
            <circle cx="114" cy="28" r="7" fill="currentColor" fillOpacity="0.3" />
            <circle cx="138" cy="54" r="6" fill="currentColor" fillOpacity="0.3" />
            <circle cx="104" cy="68" r="8" fill="currentColor" fillOpacity="0.35" />
            <circle cx="124" cy="94" r="5" fill="currentColor" fillOpacity="0.25" />
          </g>
        )}

        {variant === 'trend' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="76" y="64" width="12" height="26" rx="2" fill="currentColor" fillOpacity="0.18" />
            <rect x="96" y="50" width="12" height="40" rx="2" fill="currentColor" fillOpacity="0.22" />
            <rect x="116" y="36" width="12" height="54" rx="2" fill="currentColor" fillOpacity="0.28" />
            <path d="M72 56l22-16 18 6 26-22" strokeWidth="2.6" />
            <path d="M128 24h10v10" />
          </g>
        )}

        {variant === 'shield' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M110 22l28 10v22c0 19-12 33-28 40-16-7-28-21-28-40V32l28-10z"
              fill="currentColor"
              fillOpacity="0.16"
            />
            <path d="M98 56l9 9 16-18" strokeWidth="2.6" />
          </g>
        )}

        {variant === 'document' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M84 22h34l18 18v52a6 6 0 0 1-6 6H84a6 6 0 0 1-6-6V28a6 6 0 0 1 6-6z" fill="currentColor" fillOpacity="0.15" />
            <path d="M118 22v18h18" />
            <path d="M90 54h34M90 66h34M90 78h22" opacity="0.75" />
          </g>
        )}

        {variant === 'archive' && (
          <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="74" y="28" width="68" height="16" rx="4" fill="currentColor" fillOpacity="0.2" />
            <path d="M80 44v42a6 6 0 0 0 6 6h44a6 6 0 0 0 6-6V44" fill="currentColor" fillOpacity="0.12" />
            <path d="M100 60h16" strokeWidth="2.6" />
          </g>
        )}
      </svg>
      </span>
    </span>
  );
}
