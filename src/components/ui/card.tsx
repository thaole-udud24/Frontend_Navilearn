import * as React from 'react';
import { cn } from '@/lib/utils';
import {
  CARD_TONE_STYLE,
  CardArtwork,
  type ArtworkVariant,
  type CardTone,
} from '@/components/CardArtwork';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Lifts slightly with a softer shadow on hover — for cards that are clickable or draw the eye. */
  interactive?: boolean;
  /** Semantic EdTech color gradient family; defaults to 'surface' (subtle elevated gradient). */
  tone?: CardTone;
  /** Optional multi-layer SVG academic/tech/analytics artwork in the card's corner. */
  artwork?: ArtworkVariant;
}

/** Unified base surface for NaviLearn cards across Student & Admin in both Light and Dark Mode. */
export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, interactive, tone = 'surface', artwork, style, children, ...props }, ref) => (
    <div
      ref={ref}
      style={{
        ...CARD_TONE_STYLE[tone],
        ...style,
      }}
      className={cn(
        'group relative rounded-card border p-4 shadow-card transition-[transform,box-shadow,border-color] duration-200',
        interactive &&
          'hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(29,53,87,0.14)] dark:hover:shadow-[0_14px_34px_rgba(4,9,18,0.52)]',
        className,
      )}
      {...props}
    >
      {artwork && <CardArtwork variant={artwork} tone={tone} />}
      {children}
    </div>
  ),
);
Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('relative z-10 mb-3 flex flex-wrap items-center justify-between gap-2', className)}
      {...props}
    />
  ),
);
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn('relative z-10 font-semibold text-foreground', className)} {...props} />
  ),
);
CardTitle.displayName = 'CardTitle';
