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
import { Download, FileCheck, LineChart as LineChartIcon, Route, Target, TrendingUp } from 'lucide-react';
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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { exportMasteryReport, getMasteryProgressAnalysis, getMasteryTrend, listMasteries, setMasteryGoal } from '@/services/mastery';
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
    if (Number.isNaN(value) || value < 0 || value > 100) {
      toast('Mục tiêu phải là số từ 0 đến 100');
      return;
    }
    await setMasteryGoal(goalTarget._id, value);
    toast('Đã đặt mục tiêu Mastery');
    setGoalTarget(null);
    refetch();
  };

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
        <section className="rounded-card border border-border bg-card p-5 shadow-card">
          <h2 className="mb-3 text-base font-semibold text-foreground">Phân tích tiến độ, điểm mạnh và điểm yếu</h2>
          {analysisLoading ? (
            <p className="text-sm text-muted-foreground">Đang tải phân tích…</p>
          ) : analysisError ? (
            <p role="alert" className="text-sm text-danger">Không thể tải phân tích tiến độ.</p>
          ) : !analysis?.assessedCount ? (
            <p className="text-sm text-muted-foreground">Chưa có kết quả đánh giá cho môn học này.</p>
          ) : (
            <>
              <p className="mb-4 text-sm text-muted-foreground">
                Đã đánh giá {analysis.assessedCount} kiến thức · Trung bình {analysis.averageScore}% ·
                {' '}{analysis.strongCount} điểm mạnh · {analysis.weakCount} cần củng cố
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                {([
                  { title: 'Điểm mạnh', entries: analysis.strong, empty: 'Chưa có kiến thức đạt mức thành thạo.' },
                  { title: 'Cần củng cố', entries: analysis.weak, empty: 'Chưa có kiến thức cần củng cố.' },
                ] as const).map(({ title, entries, empty }) => (
                  <div key={title} className="rounded-xl border border-border bg-muted/20 p-4">
                    <h3 className="mb-2 font-medium text-foreground">{title}</h3>
                    {entries.length ? entries.map((entry) => (
                      <div key={entry.concept._id} className="flex items-center justify-between gap-3 border-t border-border py-2 text-sm">
                        <span className="min-w-0 truncate" title={entry.concept.name}>{entry.concept.name}</span>
                        <span className="shrink-0 font-semibold">{entry.score}%
                          <span className="ml-1 font-normal text-muted-foreground">
                            ({entry.change > 0 ? '+' : ''}{entry.change} điểm)
                          </span>
                        </span>
                      </div>
                    )) : <p className="text-sm text-muted-foreground">{empty}</p>}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
        {/* Mức sẵn sàng thi */}
        <section className="rounded-card border border-border bg-card p-5 shadow-card">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">Mức sẵn sàng thi</h2>
            <p className="text-xs text-muted-foreground">
              Ba chỉ số riêng biệt — không phải điểm dự đoán kết quả thi thật.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="flex items-center justify-between rounded-xl border border-border bg-muted/20 px-4 py-3.5">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Tiến độ lộ trình</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {readiness.progressPercent != null ? `${readiness.progressPercent}%` : '0%'}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Route className="h-4 w-4" />
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-primary/40 bg-primary-soft/25 px-4 py-3.5">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Thành thạo (Mastery)</p>
                <p className="mt-1 text-2xl font-bold text-primary">
                  {avgMastery}%
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-primary">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-muted/20 px-4 py-3.5">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Kết quả thi thử</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {readiness.latestMockScore != null ? `${readiness.latestMockScore}%` : 'Chưa có'}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <FileCheck className="h-4 w-4" />
              </span>
            </div>
          </div>
        </section>

        {/* Tiến độ theo kiến thức */}
        <section className="rounded-card border border-border bg-card p-5 shadow-card">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">Tiến độ theo kiến thức</h2>
            <span className="text-xs font-medium text-muted-foreground">
              {items.length} chủ đề · Trung bình {avgMastery}%
            </span>
          </div>
          {chartData.length > 0 ? (
            <div className="h-72 rounded-xl border border-border/60 bg-muted/20 p-4">
              <ResponsiveContainer>
                <BarChart data={chartData} margin={{ top: 20, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
                  />
                  <YAxis hide domain={[0, 105]} />
                  <Tooltip
                    formatter={(val) => [`${val ?? 0}%`, 'Thành thạo']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
                  />
                  <Bar
                    dataKey="score"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={48}
                    fill="var(--primary)"
                  >
                    <LabelList
                      dataKey="score"
                      position="top"
                      formatter={(v) => `${v ?? 0}%`}
                      style={{ fontSize: 12, fill: 'var(--muted-foreground)', fontWeight: 600 }}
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
        </section>

        {/* Bảng chi tiết kiến thức */}
        <DataTablePage<Mastery>
          columns={[
            {
              id: 'concept',
              header: 'Chủ đề / Kiến thức',
              accessorFn: (r) => conceptName(r.concept),
              size: 280,
              cell: ({ row }) => (
                <span className="font-semibold text-foreground">{conceptName(row.original.concept)}</span>
              ),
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
          ] satisfies RowAction<Mastery>[]}
        />
      </div>

      <Dialog open={!!goalTarget} onOpenChange={(v) => !v && setGoalTarget(null)}>
        <DialogContent size="sm" className="tw-scope">
          <DialogHeader>
            <DialogTitle>Đặt mục tiêu Mastery — {goalTarget && conceptName(goalTarget.concept)}</DialogTitle>
          </DialogHeader>
          <Input
            type="number"
            min={0}
            max={100}
            value={goalValue}
            onChange={(e) => setGoalValue(e.target.value)}
            placeholder="Mục tiêu (%)"
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setGoalTarget(null)}>
              Hủy
            </Button>
            <Button type="button" onClick={submitGoal}>
              Lưu mục tiêu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!trendTarget} onOpenChange={(v) => !v && setTrendTarget(null)}>
        <DialogContent size="md" className="tw-scope">
          <DialogHeader>
            <DialogTitle>Xu hướng Mastery — {trendTarget && conceptName(trendTarget.concept)}</DialogTitle>
          </DialogHeader>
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
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Chưa có đủ dữ liệu lịch sử để vẽ xu hướng.</p>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
