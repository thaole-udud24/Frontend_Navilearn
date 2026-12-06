import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, Download, FileCheck, LineChart as LineChartIcon, Route, Target, TrendingUp } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

import { AppShell } from '@/layouts/AppShell';
import { SubjectFilterPill } from '@/components/GlobalSubjectFilter';
import { DataTablePage } from '@/components/DataTablePage';
import type { RowAction } from '@/components/DataTablePage/types';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuthStore } from '@/hooks/useAuth';
import { useSelectedSubject } from '@/hooks/useSubjectStore';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { FormField } from '@/components/DialogForm';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { exportMasteryReport, getMasteryProgressAnalysis, getMasteryTrend, listMasteries, markContentComplete, setMasteryGoal } from '@/services/mastery';
import type { Mastery } from '@/services/mastery/types';
import { listGoals } from '@/services/planning';
import { useExamReadiness } from './components/ExamReadinessCard';

const LEVEL_LABEL: Record<Mastery['level'], string> = {
  novice: 'Mới bắt đầu',
  developing: 'Đang tiến bộ',
  proficient: 'Thành thạo',
  mastered: 'Xuất sắc',
};

const LEVEL_VARIANT: Record<Mastery['level'], 'neutral' | 'warning' | 'info' | 'success'> = {
  novice: 'neutral',
  developing: 'warning',
  proficient: 'info',
  mastered: 'success',
};

function conceptName(concept: Mastery['concept']) {
  if (!concept) return 'Kiến thức đã xoá';
  return typeof concept === 'string' ? concept : concept.name;
}

function shortConceptName(name: string) {
  return name.length > 18 ? `${name.slice(0, 16)}…` : name;
}

export default function MasteryPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const { selectedSubjectId } = useSelectedSubject();
  const [goalTarget, setGoalTarget] = useState<Mastery | null>(null);
  const [goalValue, setGoalValue] = useState('');
  const [trendTarget, setTrendTarget] = useState<Mastery | null>(null);

  const { data: trend } = useQuery({
    queryKey: ['mastery-trend', trendTarget?._id],
    queryFn: () => getMasteryTrend(trendTarget!._id),
    enabled: !!trendTarget,
  });

  const { data, refetch } = useQuery({
    queryKey: ['mastery-list', selectedSubjectId ?? 'all'],
    queryFn: () => listMasteries({ page: 1, limit: 200, subjectId: selectedSubjectId ?? undefined }),
  });

  const { data: analysis, isLoading: analysisLoading, isError: analysisError } = useQuery({
    queryKey: ['mastery-progress-analysis', selectedSubjectId ?? 'all'],
    queryFn: () => getMasteryProgressAnalysis(selectedSubjectId ?? undefined),
  });

  const { data: goalsRes } = useQuery({
    queryKey: ['mastery-goals', selectedSubjectId ?? 'all'],
    queryFn: () => listGoals({ limit: 50, subjectId: selectedSubjectId ?? undefined }),
  });
  const activeGoals = (goalsRes?.data ?? []).filter((g) => g.status === 'active');
  const primaryGoal = activeGoals[0] ?? null;
  const readiness = useExamReadiness(primaryGoal?._id);

  const items = useMemo(() => data?.data ?? [], [data]);
  const avgMastery = useMemo(() => {
    if (items.length === 0) return readiness.overallMastery ?? 0;
    return Math.round(items.reduce((sum, m) => sum + m.score, 0) / items.length);
  }, [items, readiness.overallMastery]);

  const chartData = useMemo(
    () =>
      items.map((m) => {
        const fullName = conceptName(m.concept);
        return { name: shortConceptName(fullName), fullName, score: m.score };
      }),
    [items],
  );

  const submitGoal = async () => {
    if (!goalTarget) return;
    const value = Number(goalValue);
    if (goalValue.trim() === '' || !Number.isFinite(value) || value < 0 || value > 100) {
      toast('Điểm mục tiêu phải từ 0 đến 100');
      return;
    }
    try {
      await setMasteryGoal(goalTarget._id, value);
      toast('Cập nhật mục tiêu thành thạo thành công');
      setGoalTarget(null);
      refetch();
    } catch {
      toast.error('Cập nhật mục tiêu thành thạo thất bại');
    }
  };

  // BUG-08: topics/entries in this page had no click handler at all — nothing to navigate to a
  // lesson/practice for that concept. Route to the practice list filtered by that concept, the
  // closest existing screen to "làm bài luyện tập củng cố chủ đề đó".
  const goPracticeConcept = (conceptId: string) => navigate(`${PATHS.student.practice}?concept=${conceptId}`);

  const handleExport = async () => {
    const report = await exportMasteryReport({});
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bao-cao-mastery.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      menu={studentMenu}
      title="Mức độ thành thạo"
      breadcrumb={['Trang chủ', 'Mức độ thành thạo']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      {/* Header row with compact subject filter & export button */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Mức độ thành thạo</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {primaryGoal
              ? `Mục tiêu: ${primaryGoal.title}${primaryGoal.examName ? ` — ${primaryGoal.examName}` : ''}.`
              : 'Theo dõi mức độ nắm vững kiến thức và độ sẵn sàng cho kỳ thi theo từng môn học.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SubjectFilterPill />
          <Button type="button" variant="outline" onClick={handleExport} className="bg-card">
            <Download className="h-4 w-4" /> Xuất báo cáo
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        {/* Zone 1: Mức sẵn sàng thi — 3 Bento KPI Cards */}
        <section aria-label="Mức sẵn sàng thi" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">Mức sẵn sàng thi</h2>
            <p className="text-xs text-muted-foreground">
              Ba chỉ số riêng biệt — không phải điểm dự đoán kết quả thi thật.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card tone="overview" artwork="target" className="p-5">
              <div className="relative z-10 flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-500)] to-[var(--cyan)] text-white shadow-sm">
                  <Route className="h-4.5 w-4.5" />
                </span>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Tiến độ lộ trình
                </p>
              </div>
              <p className="relative z-10 mt-3 text-3xl font-extrabold tabular-nums text-foreground">
                {readiness.progressPercent != null ? `${readiness.progressPercent}%` : '0%'}
              </p>
              <div className="relative z-10 mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--brand-500)] to-[var(--cyan)] transition-[width] duration-700"
                  style={{ width: `${Math.min(100, readiness.progressPercent ?? 0)}%` }}
                />
              </div>
            </Card>

            <Card tone="achievement" artwork="medal" className="p-5">
              <div className="relative z-10 flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-500)] to-[var(--status-success)] text-white shadow-sm">
                  <TrendingUp className="h-4.5 w-4.5" />
                </span>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Thành thạo (Mastery)
                </p>
              </div>
              <p className="relative z-10 mt-3 text-3xl font-extrabold tabular-nums text-foreground">
                {avgMastery}%
              </p>
              <div className="relative z-10 mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--brand-500)] to-[var(--status-success)] transition-[width] duration-700"
                  style={{ width: `${Math.min(100, avgMastery)}%` }}
                />
              </div>
            </Card>

            <Card tone="progress" artwork="document" className="p-5">
              <div className="relative z-10 flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--indigo-brand)] to-[var(--brand-500)] text-white shadow-sm">
                  <FileCheck className="h-4.5 w-4.5" />
                </span>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Kết quả thi thử
                </p>
              </div>
              <p className="relative z-10 mt-3 text-3xl font-extrabold tabular-nums text-foreground">
                {readiness.latestMockScore != null ? `${readiness.latestMockScore}%` : 'Chưa có'}
              </p>
              <div className="relative z-10 mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--indigo-brand)] to-[var(--brand-500)] transition-[width] duration-700"
                  style={{ width: `${Math.min(100, readiness.latestMockScore ?? 0)}%` }}
                />
              </div>
            </Card>
          </div>
        </section>

        {/* Zone 2: Phân tích tiến độ, điểm mạnh và điểm yếu */}
        <Card className="p-5">
          <div className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-foreground">Phân tích tiến độ, điểm mạnh và điểm yếu</h2>
              {analysis?.assessedCount ? (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Tổng hợp từ kết quả luyện tập và kiểm tra gần đây
                </p>
              ) : null}
            </div>
            {analysis?.assessedCount ? (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded-full bg-muted px-2.5 py-0.5 font-semibold text-foreground">
                  {analysis.assessedCount} đã đánh giá
                </span>
                <span className="rounded-full bg-[var(--status-info-soft)] px-2.5 py-0.5 font-semibold text-[var(--brand-deep)] dark:text-[var(--brand-primary)]">
                  TB {analysis.averageScore}%
                </span>
                <span className="rounded-full bg-[var(--status-success-soft)] px-2.5 py-0.5 font-semibold text-[var(--mint-foreground)] dark:text-[var(--status-success)]">
                  {analysis.strongCount} điểm mạnh
                </span>
                <span className="rounded-full bg-[var(--status-warning-soft)] px-2.5 py-0.5 font-semibold text-[var(--amber-foreground)] dark:text-[var(--status-warning)]">
                  {analysis.weakCount} cần củng cố
                </span>
              </div>
            ) : null}
          </div>

          {analysisLoading ? (
            <p className="text-sm text-muted-foreground">Đang tải phân tích…</p>
          ) : analysisError ? (
            <p role="alert" className="text-sm text-danger">Không thể tải phân tích tiến độ.</p>
          ) : !analysis?.assessedCount ? (
            <p className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground">
              Chưa có kết quả đánh giá cho môn học này.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {([
                {
                  title: 'Điểm mạnh',
                  entries: analysis.strong,
                  empty: 'Chưa có kiến thức đạt mức thành thạo.',
                  isStrong: true,
                },
                {
                  title: 'Cần củng cố',
                  entries: analysis.weak,
                  empty: 'Chưa có kiến thức cần củng cố.',
                  isStrong: false,
                },
              ] as const).map(({ title, entries, empty, isStrong }) => (
                <div key={title} className="rounded-xl border border-border/80 bg-muted/20 p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-lg',
                          isStrong
                            ? 'bg-[var(--status-success-soft)] text-[var(--status-success)]'
                            : 'bg-[var(--status-warning-soft)] text-[var(--status-warning)]',
                        )}
                      >
                        {isStrong ? <Award className="h-4 w-4" /> : <Target className="h-4 w-4" />}
                      </span>
                      <h3 className="text-sm font-bold text-foreground">{title}</h3>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">{entries.length} mục</span>
                  </div>
                  {entries.length ? (
                    <div className="space-y-2.5">
                      {entries.map((entry) => (
                        <button
                          type="button"
                          key={entry.concept._id}
                          onClick={() => goPracticeConcept(entry.concept._id)}
                          className="w-full rounded-lg border border-border/70 bg-card px-3 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-primary-soft/30"
                        >
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="min-w-0 truncate font-medium text-foreground" title={entry.concept.name}>
                              {entry.concept.name}
                            </span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span
                                className={cn(
                                  'rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                                  entry.change > 0
                                    ? 'bg-[var(--status-success-soft)] text-[var(--mint-foreground)] dark:text-[var(--status-success)]'
                                    : entry.change < 0
                                      ? 'bg-[var(--status-danger-soft)] text-[var(--blush-foreground)] dark:text-[var(--status-danger)]'
                                      : 'bg-muted text-muted-foreground',
                                )}
                              >
                                {entry.change > 0 ? `+${entry.change}` : entry.change}đ
                              </span>
                              <span className="font-bold tabular-nums text-foreground">{entry.score}%</span>
                            </div>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn(
                                'h-full rounded-full transition-[width] duration-500',
                                isStrong ? 'bg-[var(--status-success)]' : 'bg-[var(--status-warning)]',
                              )}
                              style={{ width: `${Math.min(100, entry.score)}%` }}
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="py-4 text-center text-sm text-muted-foreground">{empty}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Zone 3: Tiến độ theo kiến thức */}
        <Card className="p-5">
          <div className="relative z-10 mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">Tiến độ theo kiến thức</h2>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
              {items.length} chủ đề · Trung bình {avgMastery}%
            </span>
          </div>
          {chartData.length > 0 ? (
            <div className="h-80 rounded-xl border border-border/60 bg-muted/15 p-4">
              <ResponsiveContainer>
                <BarChart data={chartData} margin={{ top: 20, right: 12, left: -12, bottom: 24 }}>
                  <defs>
                    <linearGradient id="masteryBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--brand-primary)" />
                      <stop offset="100%" stopColor="var(--cyan)" stopOpacity={0.85} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    angle={chartData.length > 6 ? -22 : 0}
                    textAnchor={chartData.length > 6 ? 'end' : 'middle'}
                    height={chartData.length > 6 ? 60 : 32}
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  />
                  <YAxis hide domain={[0, 108]} />
                  <Tooltip
                    cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
                    contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
                    labelStyle={{ color: 'var(--foreground)' }}
                    itemStyle={{ color: 'var(--foreground)' }}
                    formatter={(val) => [`${val ?? 0}%`, 'Thành thạo']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
                  />
                  <Bar
                    dataKey="score"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={44}
                    fill="url(#masteryBarGrad)"
                  >
                    <LabelList
                      dataKey="score"
                      position="top"
                      formatter={(v) => `${v ?? 0}%`}
                      style={{ fontSize: 11, fill: 'var(--muted-foreground)', fontWeight: 600 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 text-sm text-muted-foreground">
              Chưa có dữ liệu thành thạo cho môn học này.
            </div>
          )}
        </Card>

        {/* Bảng chi tiết kiến thức */}
        <DataTablePage<Mastery>
          columns={[
            {
              id: 'concept',
              header: 'Chủ đề / Kiến thức',
              accessorFn: (r) => conceptName(r.concept),
              size: 280,
              cell: ({ row }) => {
                const concept = row.original.concept;
                const id = typeof concept === 'string' ? concept : concept?._id;
                return id ? (
                  <button
                    type="button"
                    className="text-left font-semibold text-foreground hover:text-primary hover:underline"
                    onClick={() => goPracticeConcept(id)}
                  >
                    {conceptName(concept)}
                  </button>
                ) : <span className="font-semibold text-foreground">{conceptName(concept)}</span>;
              },
            },
            {
              id: 'level',
              accessorKey: 'level',
              header: 'Mức độ',
              size: 140,
              cell: ({ row }) => (
                <StatusBadge variant={LEVEL_VARIANT[row.original.level]}>
                  {LEVEL_LABEL[row.original.level]}
                </StatusBadge>
              ),
            },
            {
              id: 'score',
              accessorKey: 'score',
              header: 'Thành thạo',
              size: 120,
              cell: ({ row }) => (
                <span
                  className={cn(
                    'font-bold',
                    row.original.score >= 60 ? 'text-primary' : 'text-foreground',
                  )}
                >
                  {row.original.score}%
                </span>
              ),
            },
            {
              id: 'attempts',
              accessorKey: 'attemptsCount',
              header: 'Số lần làm / đúng',
              size: 150,
              cell: ({ row }) => (
                <span className="text-muted-foreground">
                  {row.original.attemptsCount} lần · {row.original.correctCount} đúng
                </span>
              ),
            },
            {
              id: 'goalScore',
              accessorKey: 'goalScore',
              header: 'Mục tiêu',
              size: 110,
              cell: ({ row }) =>
                row.original.goalScore != null ? `${row.original.goalScore}%` : 'Chưa đặt',
            },
          ] satisfies ColumnDef<Mastery>[]}
          data={items}
          getRowId={(r) => r._id}
          searchPlaceholder="Tìm theo tên chủ đề kiến thức…"
          emptyLabel="Chưa có dữ liệu thành thạo cho môn học này."
          rowActions={[
            {
              key: 'practice',
              label: 'Luyện tập chủ đề này',
              icon: <Target className="h-4 w-4" />,
              hidden: (m) => !m.concept || typeof m.concept === 'string',
              onSelect: (m) => typeof m.concept !== 'string' && m.concept && goPracticeConcept(m.concept._id),
            },
            {
              key: 'goal',
              label: 'Đặt mục tiêu',
              icon: <Target className="h-4 w-4" />,
              onSelect: (m) => {
                setGoalTarget(m);
                setGoalValue(String(m.goalScore ?? 80));
              },
            },
            {
              key: 'trend',
              label: 'Xem xu hướng',
              icon: <LineChartIcon className="h-4 w-4" />,
              onSelect: (m) => setTrendTarget(m),
            },
            {
              key: 'complete-content',
              label: 'Đánh dấu đã học',
              icon: <CheckCircle2 className="h-4 w-4" />,
              onSelect: async (m) => {
                const cid = typeof m.concept === 'string' ? m.concept : m.concept?._id;
                if (!cid) return;
                await markContentComplete(cid, 'mastery-review');
                toast.success('Đã đánh dấu hoàn thành nội dung học');
                refetch();
              },
            },
          ] satisfies RowAction<Mastery>[]}
        />
      </div>

      {goalTarget && <RecordFormDialog onClose={() => setGoalTarget(null)} mode="edit" entityName="Mục tiêu thành thạo" size="sm" onSubmit={submitGoal}>
        <div className="grid gap-4">
          <FormField label="Kiến thức">
            <Input value={goalTarget ? conceptName(goalTarget.concept) : ''} disabled />
          </FormField>
          <FormField label="Mục tiêu (%)" required>
            <Input
              type="number"
              min={0}
              max={100}
              value={goalValue}
              onChange={(e) => setGoalValue(e.target.value)}
              placeholder="Mục tiêu (%)"
            />
          </FormField>
        </div>
      </RecordFormDialog>}

      {trendTarget && <RecordFormDialog onClose={() => setTrendTarget(null)} mode="view" entityName="Xu hướng thành thạo">
        <div className="mb-4 grid gap-4">
          <FormField label="Kiến thức">
            <Input value={trendTarget ? conceptName(trendTarget.concept) : ''} disabled />
          </FormField>
        </div>
          {trend && trend.points.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer>
                <LineChart
                  data={trend.points.map((p, i) => ({
                    index: i + 1,
                    score: p.score,
                    date: p.at ? new Date(p.at).toLocaleDateString('vi-VN') : `#${i + 1}`,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} />
                  <Tooltip
                    cursor={{ stroke: 'var(--border)' }}
                    contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
                    labelStyle={{ color: 'var(--foreground)' }}
                    itemStyle={{ color: 'var(--foreground)' }}
                  />
                  <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Chưa có đủ dữ liệu lịch sử để vẽ xu hướng.</p>
          )}
      </RecordFormDialog>}
    </AppShell>
  );
}
