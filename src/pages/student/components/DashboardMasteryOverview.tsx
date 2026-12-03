import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  RefreshCcw,
  TrendingUp,
} from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { PATHS } from '@/routes/paths';
import {
  getMasteryDashboard,
  type DashboardLearningState,
} from '@/services/mastery/dashboard.api';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { CardArtwork } from '@/components/CardArtwork';

import { dashboardMockEnabled, mockMasteryDashboard } from '../dashboard.mock';

const STATE_CONFIG: Record<
  DashboardLearningState,
  { label: string; barColor: string; dotColor: string; badgeClass: string }
> = {
  LEARNING: {
    label: 'Đang học',
    barColor: 'var(--brand-primary)',
    dotColor: 'var(--brand-primary)',
    badgeClass: 'bg-[var(--status-info-soft)] text-[var(--brand-deep)] dark:text-[var(--brand-primary)]',
  },
  PRACTICING: {
    label: 'Đang luyện tập',
    barColor: 'var(--indigo-brand)',
    dotColor: 'var(--indigo-brand)',
    badgeClass: 'bg-[var(--indigo-soft)] text-[var(--lavender-foreground)]',
  },
  UNDERSTOOD: {
    label: 'Đã hiểu',
    barColor: 'var(--status-success)',
    dotColor: 'var(--status-success)',
    badgeClass: 'bg-[var(--status-success-soft)] text-[var(--mint-foreground)] dark:text-[var(--status-success)]',
  },
  APPLIED: {
    label: 'Đã áp dụng',
    barColor: 'var(--cyan)',
    dotColor: 'var(--cyan)',
    badgeClass: 'bg-[var(--cyan-soft)] text-[var(--teal-foreground)]',
  },
  DECAY_RISK: {
    label: 'Cần ôn lại',
    barColor: 'var(--status-warning)',
    dotColor: 'var(--status-warning)',
    badgeClass: 'bg-[var(--status-warning-soft)] text-[var(--amber-foreground)] dark:text-[var(--status-warning)]',
  },
};

function TrendTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const val = payload[0]?.value;
  return (
    <div className="rounded-xl border border-border bg-card/95 px-3.5 py-2 text-xs shadow-card backdrop-blur-sm">
      <div className="font-semibold text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-bold text-[var(--brand-primary)]">
        {val === null || val === undefined ? '—' : `${val}%`}
      </div>
    </div>
  );
}

export function DashboardMasteryOverview() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reduced = useReducedMotion();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard-mastery-overview', dashboardMockEnabled],
    queryFn: () =>
      dashboardMockEnabled
        ? Promise.resolve(mockMasteryDashboard)
        : getMasteryDashboard(),
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl border border-border bg-card/60" />
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
        Không tải được số liệu Mastery.
      </p>
    );
  }

  const { summary, stateCounts, trend, weakConcepts } = data;
  const states = Object.entries(STATE_CONFIG) as Array<
    [DashboardLearningState, (typeof STATE_CONFIG)[DashboardLearningState]]
  >;
  const avgPercent = summary.averageMastery ?? 0;
  const masteredRatio = summary.trackedConcepts
    ? Math.round((summary.masteredConcepts / summary.trackedConcepts) * 100)
    : 0;
  const riskRatio = summary.trackedConcepts
    ? Math.round((summary.decayRiskConcepts / summary.trackedConcepts) * 100)
    : 0;

  return (
    <section className="space-y-5" aria-label="Tổng quan Mastery">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">Tổng quan học tập</h2>
          <p className="text-xs text-muted-foreground">
            Theo dõi mức độ nắm vững kiến thức và tiến bộ theo thời gian thực
          </p>
        </div>
        <button
          type="button"
          onClick={() => void queryClient.invalidateQueries()}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-sm transition-colors hover:bg-muted"
        >
          <RefreshCcw className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
          Làm mới số liệu
        </button>
      </div>

      {/* 3 Colorful Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {/* Card 1: Mastery trung bình (Blue / Cyan) */}
        <div
          className="group relative overflow-hidden rounded-2xl border p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
          style={{ background: 'var(--dash-stat-blue-bg)', borderColor: 'var(--dash-stat-blue-border)' }}
        >
          <CardArtwork variant="trend" tone="overview" />
          <div className="relative z-10 flex items-start justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-500)] to-[var(--cyan)] text-white shadow-sm">
              <TrendingUp className="h-5 w-5" />
            </span>
            <span className="rounded-full bg-[var(--status-info-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-deep)] dark:text-[var(--brand-primary)]">
              {summary.assessedConcepts} khái niệm
            </span>
          </div>
          <p className="relative z-10 mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Mastery trung bình
          </p>
          <p className="relative z-10 mt-1 text-3xl font-extrabold tabular-nums text-foreground">
            {summary.averageMastery === null ? '—' : `${summary.averageMastery}%`}
          </p>
          <div className="relative z-10 mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--brand-500)] to-[var(--cyan)] transition-[width] duration-700"
              style={{ width: `${Math.min(100, avgPercent)}%` }}
            />
          </div>
        </div>

        {/* Card 2: Đã nắm vững (Blue / Mint) */}
        <div
          className="group relative overflow-hidden rounded-2xl border p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
          style={{ background: 'var(--dash-stat-mint-bg)', borderColor: 'var(--dash-stat-mint-border)' }}
        >
          <CardArtwork variant="medal" tone="achievement" />
          <div className="relative z-10 flex items-start justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-500)] to-[var(--status-success)] text-white shadow-sm">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <span className="rounded-full bg-[var(--status-success-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--mint-foreground)] dark:text-[var(--status-success)]">
              {masteredRatio}% tổng số
            </span>
          </div>
          <p className="relative z-10 mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Đã nắm vững
          </p>
          <p className="relative z-10 mt-1 text-3xl font-extrabold tabular-nums text-foreground">
            {summary.masteredConcepts}
          </p>
          <div className="relative z-10 mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--brand-500)] to-[var(--status-success)] transition-[width] duration-700"
              style={{ width: `${Math.min(100, masteredRatio)}%` }}
            />
          </div>
        </div>

        {/* Card 3: Có nguy cơ quên (Blue / Coral) */}
        <div
          className="group relative overflow-hidden rounded-2xl border p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
          style={{ background: 'var(--dash-stat-peach-bg)', borderColor: 'var(--dash-stat-peach-border)' }}
        >
          <CardArtwork variant="target" tone="danger" />
          <div className="relative z-10 flex items-start justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-500)] to-[var(--status-danger)] text-white shadow-sm">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <span className="rounded-full bg-[var(--status-danger-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--blush-foreground)] dark:text-[var(--status-danger)]">
              {summary.decayRiskConcepts > 0 ? 'Cần ôn lại' : 'Ổn định'}
            </span>
          </div>
          <p className="relative z-10 mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Có nguy cơ quên
          </p>
          <p className="relative z-10 mt-1 text-3xl font-extrabold tabular-nums text-foreground">
            {summary.decayRiskConcepts}
          </p>
          <div className="relative z-10 mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--brand-500)] to-[var(--status-danger)] transition-[width] duration-700"
              style={{ width: `${Math.min(100, riskRatio)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Knowledge Status + Mastery Trend */}
      <div className="grid items-stretch gap-5 lg:grid-cols-12">
        {/* Knowledge Status */}
        <Card className="flex h-full flex-col justify-between rounded-2xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-foreground">Trạng thái kiến thức</h3>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
              {summary.trackedConcepts} khái niệm
            </span>
          </div>
          <div className="mt-4 space-y-3.5">
            {states.map(([state, cfg]) => {
              const count = stateCounts[state];
              const percent = summary.trackedConcepts
                ? Math.round((count / summary.trackedConcepts) * 100)
                : 0;

              return (
                <div key={state}>
                  <div className="mb-1.5 flex items-center justify-between text-xs sm:text-sm">
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cfg.dotColor }} />
                      {cfg.label}
                    </span>
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold tabular-nums', cfg.badgeClass)}>
                      {count} ({percent}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
                    <div
                      className="h-full rounded-full transition-[width] duration-700 ease-out"
                      style={{ width: `${percent}%`, backgroundColor: cfg.barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Mastery Trend (Recharts AreaChart) */}
        <Card className="flex h-full flex-col justify-between rounded-2xl p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-foreground">Xu hướng Mastery 7 ngày</h3>
            <span className="rounded-full bg-[var(--cyan-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--teal-foreground)]">
              Trung bình (%)
            </span>
          </div>
          {trend.every((point) => point.averageMastery === null) ? (
            <div className="mt-8 flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-border text-center">
              <Award className="mb-2 h-8 w-8 text-muted-foreground/60" />
              <p className="text-sm text-muted-foreground">
                Chưa có kết quả đánh giá để vẽ xu hướng.
              </p>
            </div>
          ) : (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="masteryTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--cyan)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="var(--brand-primary)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value: string) => value.slice(5)}
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<TrendTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="averageMastery"
                    name="Mastery trung bình"
                    stroke="var(--brand-primary)"
                    strokeWidth={2.5}
                    fill="url(#masteryTrendFill)"
                    dot={{ r: 3.5, fill: 'var(--cyan)', stroke: 'var(--brand-primary)', strokeWidth: 1.5 }}
                    activeDot={{ r: 6, fill: 'var(--brand-primary)', stroke: 'var(--card)', strokeWidth: 2 }}
                    connectNulls
                    isAnimationActive={!reduced}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Weak Concepts */}
      <Card className="rounded-2xl p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--status-danger)]" />
            <h3 className="font-bold text-foreground">Kiến thức yếu cần củng cố</h3>
          </div>
          <button
            type="button"
            onClick={() => navigate(PATHS.student.mastery)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
          >
            <span>Xem Mastery</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        {weakConcepts.length === 0 ? (
          <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-dashed border-border/80 bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-success)]" />
            <span>Tuyệt vời! Chưa có khái niệm yếu từ kết quả đánh giá.</span>
          </div>
        ) : (
          <div className="relative z-10 mt-3 grid gap-2.5 sm:grid-cols-3">
            {weakConcepts.map((item) => (
              <button
                key={item.conceptId}
                type="button"
                onClick={() => navigate(PATHS.student.mastery)}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/85 px-3.5 py-2.5 text-left shadow-sm backdrop-blur-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--brand-primary)]/40 hover:shadow-md"
              >
                <span className="min-w-0 truncate text-sm font-semibold text-foreground">{item.name}</span>
                <span className="shrink-0 rounded-full bg-[var(--status-danger-soft)] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[var(--blush-foreground)] dark:text-[var(--status-danger)]">
                  {item.score}%
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
