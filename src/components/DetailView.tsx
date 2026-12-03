import type { ReactNode } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Same "soft empty" convention as StatusBadge's own empty state — reused here so a blank optional
 * field reads the same way everywhere, instead of a bare "—" dash. */
export function EmptyValue({ label = 'Chưa có' }: { label?: string }) {
  return <span className="text-xs italic text-muted-foreground/70">{label}</span>;
}

/** Required-missing is a data problem, not an absent-by-design optional field — rendered as a
 * visible error, never silently blank like EmptyValue. */
export function MissingRequiredValue({ label = 'Thiếu dữ liệu bắt buộc' }: { label?: string }) {
  return <span className="text-xs font-medium text-destructive">{label}</span>;
}

/** `*` marker for a required form field label — only pass `required` when the field is actually
 * required by backend validation; never decorate an optional field with it. */
export function FieldLabel({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <span className="text-sm font-medium text-foreground">
      {children}
      {required && <span aria-hidden className="ml-0.5 text-destructive">*</span>}
      {required && <span className="sr-only"> (bắt buộc)</span>}
    </span>
  );
}

/** Consistent true/false rendering for boolean business flags (published, active, verified, …) —
 * reuse this instead of each page inventing its own icon/color for the same kind of value. */
export function BooleanStatus({ value, trueLabel, falseLabel }: { value: boolean; trueLabel: string; falseLabel: string }) {
  return value ? (
    <span className="inline-flex items-center gap-1 text-sm text-[var(--status-success)]">
      <CheckCircle2 className="h-4 w-4" /> {trueLabel}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      <XCircle className="h-4 w-4" /> {falseLabel}
    </span>
  );
}

/** One label/value row in a DetailView. Pass `empty` when the field has no value — renders
 * EmptyValue (optional field) or MissingRequiredValue (required field with no value) instead of
 * letting the caller invent its own placeholder per field. */
export function DetailField({
  label,
  children,
  empty,
  requiredMissing,
  className,
}: {
  label: string;
  children?: ReactNode;
  empty?: boolean;
  requiredMissing?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
      <div className="text-sm text-foreground">
        {empty ? requiredMissing ? <MissingRequiredValue /> : <EmptyValue /> : children}
      </div>
    </div>
  );
}

/** Read-only record detail — real data from the API, never the edit form reused as a "view mode".
 * Fields with no value go through DetailField's `empty`/`requiredMissing`, never fabricated. */
export function DetailView({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className="tw-scope max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </DialogHeader>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
        <DialogFooter>
          {footer}
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
