import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

import { PATHS } from '@/routes/paths';
import { CardArtwork } from '@/components/CardArtwork';
import { getNextBestAction, startNextBestAction } from '@/services/adaptive';

import { dashboardMockEnabled, mockNextBestAction } from '../dashboard.mock';

/** AP-ADP-01/02: real "việc tiếp theo nên làm" recommendation, ranked by BR-40 priority. */
export function NextBestActionCard() {
  const navigate = useNavigate();
  const { data: action, isLoading } = useQuery({
    queryKey: ['adaptive', 'next-best-action'],
    queryFn: () =>
      dashboardMockEnabled
        ? Promise.resolve(mockNextBestAction)
        : getNextBestAction(),
  });

  const startMutation = useMutation({
    mutationFn: startNextBestAction,
    onSuccess: () => {
      toast.success('Đã bắt đầu hoạt động được gợi ý');
      navigate(PATHS.student.practice);
    },
    onError: () => toast.error('Không thể bắt đầu hoạt động này'),
  });

  if (isLoading) return null;

  return (
    <div
      className="group relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center sm:p-6"
      style={{
        background: 'var(--dash-next-bg)',
        borderColor: 'var(--dash-next-border)',
      }}
    >
      <CardArtwork variant="lightbulb" tone="progress" />

      <div className="relative z-10 flex min-w-0 flex-1 items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-500)] to-[var(--sky-blue)] text-white shadow-md">
          <Compass className="h-6 w-6" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-primary)]/12 px-2.5 py-0.5 text-xs font-bold text-[var(--brand-deep)] dark:bg-[var(--brand-primary)]/20 dark:text-[var(--brand-primary)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Việc tiếp theo nên làm</span>
          </div>
          {action ? (
            <>
              <p className="mt-1.5 text-base font-bold leading-snug text-foreground sm:text-lg">
                Ôn tập chủ đề {action.concept.name}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{action.reason}</p>
            </>
          ) : (
            <p className="mt-1.5 text-sm text-muted-foreground">
              Chưa có đủ dữ liệu để gợi ý — hãy làm vài bài luyện tập trước.
            </p>
          )}
        </div>
      </div>

      {action && (
        <div className="relative z-10 shrink-0">
          <button
            type="button"
            onClick={() => startMutation.mutate()}
            disabled={dashboardMockEnabled || startMutation.isPending}
            className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-600)] to-[var(--brand-500)] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(78,136,217,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 sm:w-auto"
          >
            <span>
              {dashboardMockEnabled
                ? 'Dữ liệu xem thử'
                : startMutation.isPending
                  ? 'Đang bắt đầu…'
                  : 'Bắt đầu học'}
            </span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      )}
    </div>
  );
}
