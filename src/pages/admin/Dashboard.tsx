import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useReducedMotion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileBarChart2,
  RefreshCcw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';

import { AppShell } from '@/layouts/AppShell';
import { adminMenu } from '@/config/menu.admin';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
import { cn } from '@/lib/utils';
import { ENDPOINTS } from '@/services/endpoints';
import { getActiveUsers, getVolumeReport, type ActiveUsersUnit } from '@/services/admin-insights';
import { acknowledgeSystemAlert, type SystemAlert, type SystemMetrics } from '@/services/system-monitor';
import type { ApiSuccess } from '@/types/api.d';
import { request } from '@/utils/request';

type Counts = Record<string, number>;
type ReportPeriod = 7 | 30 | 90;

interface OverviewData {
  users: {
    roles: Counts;
    active: number;
    locked: number;
    dailyUsers: number;
    weeklyUsers: number;
  };
  subjectCount: number;
  attempts: { kind: string; count: number; avgScore: number | null }[];
  mastery: Counts;
  risk: { weak: number; decay: number; behind: number; ai: number };
  pending: { questions: number; ai: number; feedback: number };
  ai: { requests: number; errors: number; status: string };
  system: {
    health: { status: string };
    metrics: SystemMetrics;
    alerts: SystemAlert[];
  };
}

const ATTEMPT_KIND_LABEL: Record<string, string> = {
  practice: 'Luyện tập',
  test: 'Kiểm tra',
  mock_exam: 'Thi thử',
  unknown: 'Khác',
};

const MASTERY_BUCKETS = [
  { key: '0', label: '0–29', desc: 'Cần củng cố', color: 'var(--status-danger)' },
  { key: '30', label: '30–59', desc: 'Đang tiến bộ', color: 'var(--status-warning)' },
  { key: '60', label: '60–79', desc: 'Khá', color: 'var(--brand-primary)' },
  { key: '80', label: '80–100', desc: 'Thành thạo', color: 'var(--status-success)' },
] as const;

const UNIT_OPTIONS: { value: ActiveUsersUnit; label: string }[] = [
  { value: 'day', label: 'Ngày' },
  { value: 'week', label: 'Tuần' },
  { value: 'month', label: 'Tháng' },
];

function ChartTooltip({
  active,
  payload,
  label,
  unit,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  unit?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card/95 px-3.5 py-2 text-xs shadow-card backdrop-blur-sm">
      <div className="mb-1 font-semibold text-foreground">{label}</div>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center gap-2 text-muted-foreground">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color || 'var(--brand-primary)' }} />
          <span>{entry.name}:</span>
          <span className="font-bold text-foreground">
            {(entry.value ?? 0).toLocaleString('vi-VN')}
            {unit ? ` ${unit}` : ''}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reduced = useReducedMotion();
  const username = useAuthStore((state) => state.user?.fullName) ?? 'Quản trị viên';

  const [days, setDays] = useState<ReportPeriod>(30);
  const [activeUnit, setActiveUnit] = useState<ActiveUsersUnit>('day');

  const overviewQuery = useQuery({
    queryKey: ['admin-insights', 'overview', days],
    queryFn: async () =>
      (await request.get<ApiSuccess<OverviewData>>(ENDPOINTS.adminInsights.overview, { params: { days } })).data.data,
  });

  const activeUsersQuery = useQuery({
    queryKey: ['admin-insights', 'active-users', days, activeUnit],
    queryFn: () => getActiveUsers(days, activeUnit),
  });

  const volumeQuery = useQuery({
    queryKey: ['admin-insights', 'volume', days],
    queryFn: () => getVolumeReport(days),
  });

  const acknowledgeMutation = useMutation({
    mutationFn: acknowledgeSystemAlert,
    onSuccess: () => {
      toast.success('Đã xác nhận cảnh báo');
      void queryClient.invalidateQueries({ queryKey: ['admin-insights', 'overview'] });
    },
    onError: () => toast.error('Không xác nhận được cảnh báo'),
  });

  const isRefreshing = overviewQuery.isFetching || activeUsersQuery.isFetching || volumeQuery.isFetching;

  const handleRefresh = () => {
    void Promise.all([
      overviewQuery.refetch(),
      activeUsersQuery.refetch(),
      volumeQuery.refetch(),
    ]);
  };

  const overview = overviewQuery.data;

  const kpis = useMemo(() => {
    const totalAccounts = overview
      ? Object.values(overview.users.roles).reduce((sum, n) => sum + n, 0)
      : 0;
    const totalAttempts = overview
      ? overview.attempts.reduce((sum, item) => sum + item.count, 0)
      : 0;

    let weightedScoreSum = 0;
    let scoredAttemptCount = 0;
    overview?.attempts.forEach((item) => {
      if (item.avgScore != null && item.count > 0) {
        weightedScoreSum += item.avgScore * item.count;
        scoredAttemptCount += item.count;
      }
    });
    const avgScore = scoredAttemptCount > 0 ? (weightedScoreSum / scoredAttemptCount).toFixed(1) : null;

    const pendingTotal = overview
      ? overview.pending.questions + overview.pending.ai + overview.pending.feedback
      : 0;
    const openAlerts = overview?.system.alerts.filter((a) => !a.acknowledgedAt) ?? [];
    const totalRisks = overview
      ? overview.risk.weak + overview.risk.decay + overview.risk.behind
      : 0;

    return {
      totalAccounts,
      totalAttempts,
      avgScore,
      pendingTotal,
      openAlerts,
      actionCount: pendingTotal + openAlerts.length,
      totalRisks,
    };
  }, [overview]);

  const activeUsersSeries = useMemo(
    () =>
      (activeUsersQuery.data?.series ?? []).map((pt) => ({
        label: new Date(pt.period).toLocaleDateString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          month: 'numeric',
          ...(activeUnit === 'month' ? { year: 'numeric' } : { day: 'numeric' }),
        }),
        total: pt.total,
      })),
    [activeUsersQuery.data?.series, activeUnit],
  );

  const masterySeries = useMemo(
    () =>
      MASTERY_BUCKETS.map((b) => ({
        name: b.label,
        desc: b.desc,
        color: b.color,
        count: overview?.mastery[b.key] ?? 0,
      })),
    [overview?.mastery],
  );

  const volumeSeries = useMemo(
    () =>
      (volumeQuery.data?.byDay ?? []).map((d) => ({
        day: d.date.slice(5),
        attempts: d.attempts,
      })),
    [volumeQuery.data?.byDay],
  );

  const systemHealthy = overview?.system.health.status === 'ok';

  return (
    <AppShell
      menu={adminMenu}
      title="Trang chủ"
      breadcrumb={['Trang chủ']}
      userName={username}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
    >
      <div className="flex flex-col gap-6">
        {/* Zone 1: Header, Unified Time Filter & Actions */}
        <Card className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-foreground">Tổng quan quản trị</h1>
              {overview && (
                <StatusBadge variant={systemHealthy ? 'success' : 'danger'}>
                  {systemHealthy ? 'Hệ thống ổn định' : 'Hệ thống suy giảm'} · P95{' '}
                  {overview.system.metrics.p95LatencyMs} ms
                </StatusBadge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Theo dõi tình hình vận hành, mức độ hoạt động của người học và các vấn đề cần xử lý.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select value={String(days)} onValueChange={(v) => setDays(Number(v) as ReportPeriod)}>
              <SelectTrigger className="h-9 w-[144px]" aria-label="Khoảng thời gian báo cáo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="tw-scope">
                <SelectItem value="7">7 ngày qua</SelectItem>
                <SelectItem value="30">30 ngày qua</SelectItem>
                <SelectItem value="90">90 ngày qua</SelectItem>
              </SelectContent>
            </Select>

            <Button type="button" variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing}>
              <RefreshCcw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
              Làm mới
            </Button>

            <Button type="button" size="sm" asChild>
              <Link to={PATHS.admin.reportItems}>
                <FileBarChart2 className="h-4 w-4" />
                Xem báo cáo chi tiết
              </Link>
            </Button>
          </div>
        </Card>

        {overviewQuery.isError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/30 bg-[var(--status-danger-soft)] px-4 py-3 text-sm text-[var(--blush-foreground)] dark:text-[var(--status-danger)]"
          >
            <span>Không tải được số liệu tổng quan hệ thống. Vui lòng thử làm mới lại.</span>
            <Button type="button" size="sm" variant="outline" onClick={handleRefresh}>
              Thử lại
            </Button>
          </div>
        )}

        {/* Zone 2: 4 Core Executive KPIs */}
        {overviewQuery.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, idx) => (
              <div key={idx} className="h-32 animate-pulse rounded-card border border-border bg-card p-4" />
            ))}
          </div>
        ) : (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={Users}
              label="Tổng tài khoản"
              value={kpis.totalAccounts}
              tone="blue"
              artwork="network"
              trend={{
                direction: 'up',
                label: `${overview?.users.dailyUsers ?? 0} hoạt động 24h · ${overview?.users.locked ?? 0} khóa`,
              }}
              onViewMore={() => navigate(PATHS.admin.accountItems)}
            />
            <StatCard
              icon={Activity}
              label="Người học hoạt động"
              value={activeUsersQuery.data?.total ?? overview?.users.weeklyUsers ?? 0}
              tone="teal"
              artwork="trend"
              trend={{
                direction: 'up',
                label: `${overview?.users.weeklyUsers ?? 0} người học trong 7 ngày qua`,
              }}
              onViewMore={() => navigate(PATHS.admin.adminAnalytics)}
            />
            <StatCard
              icon={ClipboardCheck}
              label={`Lượt làm bài (${days} ngày)`}
              value={kpis.totalAttempts}
              tone="lavender"
              artwork="checklist"
              trend={{
                direction: 'up',
                label:
                  kpis.avgScore != null
                    ? `Điểm TB ${kpis.avgScore} · ${overview?.subjectCount ?? 0} môn học`
                    : `${overview?.subjectCount ?? 0} môn học dùng chung`,
              }}
              onViewMore={() => navigate(PATHS.admin.reportItems)}
            />
            <StatCard
              icon={kpis.actionCount > 0 ? AlertTriangle : CheckCircle2}
              label="Vấn đề cần xử lý"
              value={kpis.actionCount}
              tone={kpis.actionCount > 0 ? 'amber' : 'mint'}
              artwork="shield"
              trend={{
                direction: kpis.actionCount > 0 ? 'down' : 'up',
                label:
                  kpis.actionCount > 0
                    ? `${kpis.openAlerts.length} cảnh báo · ${kpis.pendingTotal} chờ duyệt`
                    : 'Không có cảnh báo hoặc tồn đọng',
              }}
              onViewMore={() => navigate(PATHS.admin.systemMonitor)}
            />
          </section>
        )}

        {/* Zone 3: Analytical Charts (Asymmetric by priority: 7 + 5, then 12) */}
        <section className="grid gap-4 lg:grid-cols-12">
          {/* Primary Chart (7 cols): Active Users Trend */}
          <Card className="flex flex-col lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Xu hướng người dùng hoạt động</CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Đơn vị: người dùng · {days} ngày qua (Tổng:{' '}
                  <span className="font-semibold text-foreground">
                    {(activeUsersQuery.data?.total ?? 0).toLocaleString('vi-VN')}
                  </span>
                  )
                </p>
              </div>
              <div className="inline-flex rounded-control border border-border bg-muted/60 p-0.5">
                {UNIT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setActiveUnit(opt.value)}
                    className={cn(
                      'rounded-[8px] px-2.5 py-1 text-xs font-medium transition-colors',
                      activeUnit === opt.value
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {activeUsersQuery.isLoading ? (
              <div className="h-[220px] animate-pulse rounded-control bg-muted/50" />
            ) : activeUsersQuery.isError ? (
              <p className="py-12 text-center text-sm text-danger">Không tải được biểu đồ người dùng hoạt động.</p>
            ) : activeUsersSeries.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Chưa có dữ liệu hoạt động trong khoảng thời gian này.
              </p>
            ) : (
              <div className="h-[220px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activeUsersSeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="adminActiveUsersFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--brand-primary)" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="var(--brand-primary)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={16}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RTooltip content={<ChartTooltip unit="người dùng" />} />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Người hoạt động"
                      stroke="var(--brand-primary)"
                      strokeWidth={2.5}
                      fill="url(#adminActiveUsersFill)"
                      dot={false}
                      activeDot={{ r: 5, fill: 'var(--brand-primary)', stroke: 'var(--card)', strokeWidth: 2 }}
                      isAnimationActive={!reduced}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Secondary Chart (5 cols): Mastery Distribution */}
          <Card className="flex flex-col lg:col-span-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle>Phân bố mức độ thành thạo</CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">Đơn vị: bản ghi Mastery theo thang điểm</p>
              </div>
              {kpis.totalRisks > 0 && (
                <StatusBadge variant="warning">{kpis.totalRisks} lượt rủi ro</StatusBadge>
              )}
            </div>

            {overviewQuery.isLoading ? (
              <div className="h-[220px] animate-pulse rounded-control bg-muted/50" />
            ) : masterySeries.every((m) => m.count === 0) ? (
              <p className="py-12 text-center text-sm text-muted-foreground">Chưa có dữ liệu Mastery.</p>
            ) : (
              <div className="h-[220px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={masterySeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RTooltip content={<ChartTooltip unit="bản ghi" />} />
                    <Bar dataKey="count" name="Số bản ghi" radius={[6, 6, 0, 0]} isAnimationActive={!reduced}>
                      {masterySeries.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Supporting Full-Width Chart (12 cols): Daily Practice & Assessment Volume */}
          <Card className="flex flex-col lg:col-span-12">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Lượt làm bài theo ngày ({days} ngày qua)</CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">Đơn vị: lượt nộp bài luyện tập, kiểm tra và thi thử</p>
              </div>
              {overview && overview.attempts.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {overview.attempts.map((a) => (
                    <span
                      key={a.kind}
                      className="inline-flex items-center gap-1.5 rounded-badge border border-border bg-muted/60 px-2.5 py-1 text-xs text-foreground"
                    >
                      <span className="font-medium text-muted-foreground">
                        {ATTEMPT_KIND_LABEL[a.kind] ?? a.kind}:
                      </span>
                      <span className="font-bold">{a.count.toLocaleString('vi-VN')}</span>
                      {a.avgScore != null && (
                        <span className="text-muted-foreground">(TB {a.avgScore})</span>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {volumeQuery.isLoading ? (
              <div className="h-[190px] animate-pulse rounded-control bg-muted/50" />
            ) : volumeQuery.isError ? (
              <p className="py-10 text-center text-sm text-danger">Không tải được biểu đồ lượt làm bài.</p>
            ) : volumeSeries.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Chưa có lượt làm bài nào trong {days} ngày qua.
              </p>
            ) : (
              <div className="h-[190px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={volumeSeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="adminVolumeFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--cyan)" stopOpacity={0.30} />
                        <stop offset="95%" stopColor="var(--brand-primary)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={18}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RTooltip content={<ChartTooltip unit="lượt" />} />
                    <Area
                      type="monotone"
                      dataKey="attempts"
                      name="Lượt làm bài"
                      stroke="var(--cyan)"
                      strokeWidth={2.5}
                      fill="url(#adminVolumeFill)"
                      dot={false}
                      activeDot={{ r: 5, fill: 'var(--cyan)', stroke: 'var(--card)', strokeWidth: 2 }}
                      isAnimationActive={!reduced}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </section>

        {/* Zone 4: Actionable Alerts & Pending Tasks */}
        <section className="grid gap-4 lg:grid-cols-2">
          {/* Pending Admin Queue */}
          <Card className="flex flex-col">
            <div className="mb-4 flex items-center justify-between gap-2">
              <CardTitle>Công việc cần xử lý</CardTitle>
              <StatusBadge variant={kpis.pendingTotal > 0 ? 'warning' : 'success'}>
                {kpis.pendingTotal > 0 ? `${kpis.pendingTotal} mục chờ` : 'Đã xử lý hết'}
              </StatusBadge>
            </div>

            <div className="divide-y divide-border">
              {[
                {
                  label: 'Báo lỗi câu hỏi',
                  count: overview?.pending.questions ?? 0,
                  to: PATHS.admin.questionIssueReports,
                  urgent: (overview?.pending.questions ?? 0) > 0,
                },
                {
                  label: 'Báo cáo câu trả lời AI',
                  count: overview?.pending.ai ?? 0,
                  to: PATHS.admin.monitoringItems,
                  urgent: (overview?.pending.ai ?? 0) > 0,
                },
                {
                  label: 'Phản hồi người dùng',
                  count: overview?.pending.feedback ?? 0,
                  to: PATHS.admin.adminReportItems,
                  urgent: (overview?.pending.feedback ?? 0) > 0,
                },
                {
                  label: 'Học viên có nguy cơ / quá hạn ôn tập',
                  count: kpis.totalRisks,
                  to: PATHS.admin.adminAnalytics,
                  urgent: false,
                },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex items-center justify-between gap-3 py-3 text-sm transition-colors first:pt-0 last:pb-0 hover:text-primary"
                >
                  <span className="font-medium text-foreground group-hover:text-primary">{item.label}</span>
                  <span className="flex items-center gap-2.5">
                    <StatusBadge variant={item.urgent ? 'warning' : item.count > 0 ? 'info' : 'neutral'}>
                      {item.count.toLocaleString('vi-VN')}
                    </StatusBadge>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </span>
                </Link>
              ))}
            </div>
          </Card>

          {/* System Alerts & Health */}
          <Card className="flex flex-col">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[var(--brand-primary)]" />
                <CardTitle>Cảnh báo &amp; Sức khỏe hệ thống</CardTitle>
              </div>
              <Link to={PATHS.admin.systemMonitor} className="text-xs font-semibold text-primary hover:underline">
                Giám sát hệ thống →
              </Link>
            </div>

            {overview && (
              <div className="mb-4 flex flex-wrap gap-2 text-xs">
                <StatusBadge variant={systemHealthy ? 'success' : 'danger'}>
                  API: {systemHealthy ? 'Hoạt động' : 'Suy giảm'}
                </StatusBadge>
                <StatusBadge variant={overview.system.metrics.errorCount > 0 ? 'danger' : 'neutral'}>
                  Lỗi 1h: {overview.system.metrics.errorCount}
                </StatusBadge>
                <StatusBadge variant={overview.ai.errors > 0 ? 'warning' : 'info'}>
                  AI: {overview.ai.requests} lượt · {overview.ai.errors} lỗi
                </StatusBadge>
              </div>
            )}

            {!overview?.system.alerts.length ? (
              <div className="flex flex-1 items-center gap-3 rounded-control border border-dashed border-border bg-muted/30 px-4 py-6 text-sm text-muted-foreground">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--status-success)]" />
                <span>Không có cảnh báo hệ thống nào đang mở.</span>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {overview.system.alerts.map((alert) => (
                  <li key={alert._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground">{alert.message}</p>
                      <p className="text-xs text-muted-foreground">
                        Giá trị: {alert.value} / Ngưỡng: {alert.threshold}
                      </p>
                    </div>
                    {alert.acknowledgedAt ? (
                      <StatusBadge variant="neutral">Đã xác nhận</StatusBadge>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={acknowledgeMutation.isPending}
                        onClick={() => acknowledgeMutation.mutate(alert._id)}
                      >
                        Xác nhận
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
