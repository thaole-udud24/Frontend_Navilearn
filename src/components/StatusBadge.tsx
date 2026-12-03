import { cn } from '@/lib/utils';

export type StatusBadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary';

const VARIANT_CLASS: Record<StatusBadgeVariant, string> = {
  success: 'bg-[var(--status-success-soft)] text-[var(--mint-foreground)] dark:text-[var(--status-success)]',
  warning: 'bg-[var(--status-warning-soft)] text-[var(--amber-foreground)] dark:text-[var(--status-warning)]',
  danger: 'bg-[var(--status-danger-soft)] text-[var(--blush-foreground)] dark:text-[var(--status-danger)]',
  info: 'bg-[var(--status-info-soft)] text-[var(--brand-deep)] dark:text-[var(--brand-primary)]',
  neutral: 'bg-muted text-muted-foreground',
  primary: 'bg-primary-soft text-primary',
};

interface StatusBadgeProps {
  variant: StatusBadgeVariant;
  children?: React.ReactNode;
  className?: string;
}

/** Status pill used across DataTablePage columns. Empty value renders the "Chưa cập nhật" placeholder. */
export function StatusBadge({ variant, children, className }: StatusBadgeProps) {
  if (children === undefined || children === null || children === '') {
    return <span className="whitespace-nowrap text-xs italic text-muted-foreground/70">Chưa cập nhật</span>;
  }
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center whitespace-nowrap rounded-badge px-2 py-1 text-xs font-semibold',
        VARIANT_CLASS[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
