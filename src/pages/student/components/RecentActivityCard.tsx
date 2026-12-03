import { CheckCircle2, Clock, Sparkles, TrendingUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Card, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/StatusBadge';

export interface StudentActivityEntry {
  id: string;
  text: string;
  time: string;
  status: 'success' | 'info' | 'ai';
  statusLabel: string;
}

const ICON: Record<StudentActivityEntry['status'], LucideIcon> = {
  success: CheckCircle2,
  info: TrendingUp,
  ai: Sparkles,
};

const ICON_BG: Record<StudentActivityEntry['status'], string> = {
  success: 'bg-success/15 text-success',
  info: 'bg-primary/15 text-primary',
  ai: 'bg-accent/20 text-accent',
};

const BADGE_VARIANT: Record<StudentActivityEntry['status'], 'success' | 'info' | 'warning'> = {
  success: 'success',
  info: 'info',
  ai: 'warning',
};

export function RecentActivityCard({ items }: { items: StudentActivityEntry[] }) {
  return (
    <Card className="flex h-full flex-col rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <CardTitle>Hoạt động gần đây</CardTitle>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
          {items.length} mục
        </span>
      </div>
      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-8 text-center">
          <Clock className="mb-2 h-7 w-7 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">Chưa có hoạt động nào gần đây.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border/80">
          {items.map((entry) => {
            const Icon = ICON[entry.status];
            return (
              <li key={entry.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                    ICON_BG[entry.status],
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{entry.text}</p>
                  <p className="text-[11px] text-muted-foreground">{entry.time}</p>
                </div>
                <StatusBadge variant={BADGE_VARIANT[entry.status]} className="shrink-0">
                  {entry.statusLabel}
                </StatusBadge>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
