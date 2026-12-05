import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { AppShell } from '@/layouts/AppShell';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/StatusBadge';
import { SubjectFilterPill } from '@/components/GlobalSubjectFilter';
import { useSelectedSubject } from '@/hooks/useSubjectStore';
import { useAuthStore } from '@/hooks/useAuth';
import { studentMenu } from '@/config/menu.student';
import { PATHS } from '@/routes/paths';
import { cn } from '@/lib/utils';
import { request } from '@/utils/request';
import type { ApiSuccess } from '@/types/api.d';

type StudyTime = {
  periodDays: number;
  totalMinutes: number;
  submittedAttempts: number;
  days: Array<{ day: string; minutes: number }>;
};

type SubjectProgress = {
  assessedCount: number;
  averageScore: number;
  concepts: Array<{
    id: string;
    name: string;
    score: number;
    level: string;
    attemptsCount: number;
  }>;
};

const LEVEL_META: Record<string, { label: string; variant: 'neutral' | 'warning' | 'info' | 'success'; bar: string }> = {
  novice: { label: 'Mới bắt đầu', variant: 'neutral', bar: 'bg-slate-400' },
  developing: { label: 'Đang tiến bộ', variant: 'warning', bar: 'bg-[var(--status-warning)]' },
  proficient: { label: 'Thành thạo', variant: 'info', bar: 'bg-[var(--brand-primary)]' },
  mastered: { label: 'Xuất sắc', variant: 'success', bar: 'bg-[var(--status-success)]' },
};

function shortDate(isoDay: string): string {
  const parts = isoDay.split('-');
  if (parts.length !== 3) return isoDay;
  return `${parts[2]}/${parts[1]}`;
}

export default function LearningReportsPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const { selectedSubjectId } = useSelectedSubject();
  const params = selectedSubjectId ? { subjectId: selectedSubjectId } : undefined;

  const timeQuery = useQuery({
    queryKey: ['student-study-time', selectedSubjectId ?? 'all'],
    queryFn: async () => {
      const response = await request.get<ApiSuccess<StudyTime>>(
        '/student-insights/study-time',
        { params },
      );
      return response.data.data;
    },
  });

  const progressQuery = useQuery({
    queryKey: ['student-subject-progress', selectedSubjectId ?? 'all'],
    queryFn: async () => {
      const response = await request.get<ApiSuccess<SubjectProgress>>(
        '/student-insights/subject-progress',
        { params },
      );
      return response.data.data;
    },
  });

  const time = timeQuery.data;
  const progress = progressQuery.data;
  const recentDays = (time?.days.slice(-7) ?? []).map((d) => ({
    ...d,
    label: shortDate(d.day),
  }));
  const recent7Total = recentDays.reduce((sum, d) => sum + d.minutes, 0);

  return (
    <AppShell
      menu={studentMenu}
      title="Báo cáo học tập"
      breadcrumb={['Trang chủ', 'Báo cáo học tập']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Báo cáo học tập</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Tổng hợp thời gian làm bài và mức độ hoàn thành kiến thức trong 30 ngày qua.
          </p>
        </div>
        <SubjectFilterPill />
      </div>

      {/* Zone 1: 4 Bento KPI Cards (Icon on left, Artwork on right — never overlapping) */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card tone="overview" artwork="checklist" className="p-5">
          <div className="relative z-10 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-500)] to-[var(--cyan)] text-white shadow-sm">
              <Clock className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Tổng thời gian (30 ngày)
            </p>
          </div>
          <p className="relative z-10 mt-3 text-2xl font-extrabold tabular-nums text-foreground">
            {time?.totalMinutes ?? 0} phút
          </p>
          <p className="relative z-10 mt-2 text-xs text-muted-foreground">
            7 ngày qua: {recent7Total} phút
          </p>
        </Card>

        <Card tone="achievement" artwork="document" className="p-5">
          <div className="relative z-10 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-500)] to-[var(--status-success)] text-white shadow-sm">
              <CheckCircle2 className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Lượt nộp bài
            </p>
          </div>
          <p className="relative z-10 mt-3 text-2xl font-extrabold tabular-nums text-foreground">
            {time?.submittedAttempts ?? 0} lượt
          </p>
          <p className="relative z-10 mt-2 text-xs text-muted-foreground">
            Trong chu kỳ {time?.periodDays ?? 30} ngày gần nhất
          </p>
        </Card>

        <Card tone="progress" artwork="books" className="p-5">
          <div className="relative z-10 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--indigo-brand)] to-[var(--brand-500)] text-white shadow-sm">
              <BookOpen className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Kiến thức đã đánh giá
            </p>
          </div>
          <p className="relative z-10 mt-3 text-2xl font-extrabold tabular-nums text-foreground">
            {progress?.assessedCount ?? 0} chủ đề
          </p>
          <p className="relative z-10 mt-2 text-xs text-muted-foreground">
            Theo bộ lọc môn học hiện tại
          </p>
        </Card>

        <Card tone="warning" artwork="trend" className="p-5">
          <div className="relative z-10 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-500)] to-[var(--status-warning)] text-white shadow-sm">
              <TrendingUp className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Điểm trung bình
            </p>
          </div>
          <p className="relative z-10 mt-3 text-2xl font-extrabold tabular-nums text-foreground">
            {progress?.averageScore ?? 0}%
          </p>
          <p className="relative z-10 mt-2 text-xs text-muted-foreground">
            Trung bình trên các chủ đề đã đánh giá
          </p>
        </Card>
      </div>

      {/* Zone 2: 5/7 Bento Grid */}
      <div className="grid items-stretch gap-5 lg:grid-cols-12">
        <Card className="flex h-full flex-col justify-between p-5 lg:col-span-5">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-foreground">Thời gian làm bài 7 ngày</h2>
              <span className="rounded-full bg-[var(--status-info-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand-deep)] dark:text-[var(--brand-primary)]">
                Phút / ngày
              </span>
            </div>
            {timeQuery.isLoading ? (
              <p className="py-12 text-center text-sm text-muted-foreground">Đang tải…</p>
            ) : timeQuery.isError ? (
              <p role="alert" className="py-12 text-center text-sm text-danger">
                Không thể tải thống kê thời gian.
              </p>
            ) : (
              <div className="mt-2 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={recentDays} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    />
                    <Tooltip
                      cursor={{ fill: 'var(--muted)', opacity: 0.35 }}
                      contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
                      labelStyle={{ color: 'var(--foreground)' }}
                      itemStyle={{ color: 'var(--foreground)' }}
                      formatter={(val) => [`${val ?? 0} phút`, 'Thời gian']}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.day ?? ''}
                    />
                    <Bar
                      dataKey="minutes"
                      fill="var(--brand-primary)"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          <p className="mt-3 border-t border-border/70 pt-3 text-xs text-muted-foreground">
            Tính từ thời điểm bắt đầu phiên làm bài đến khi nộp bài.
          </p>
        </Card>

        <Card className="flex h-full flex-col p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-foreground">Tiến độ theo môn</h2>
              {progress?.assessedCount ? (
                <p className="text-xs text-muted-foreground">
                  {progress.assessedCount} kiến thức đã đánh giá · Trung bình {progress.averageScore}%
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => navigate(PATHS.student.mastery)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
            >
              <span>Xem Mức độ thành thạo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {progressQuery.isLoading ? (
            <p className="py-12 text-center text-sm text-muted-foreground">Đang tải…</p>
          ) : progressQuery.isError ? (
            <p role="alert" className="py-12 text-center text-sm text-danger">
              Không thể tải báo cáo tiến độ.
            </p>
          ) : !progress?.assessedCount ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm text-muted-foreground">
              Chưa có kết quả đánh giá cho môn đang chọn.
            </div>
          ) : (
            <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
              {progress.concepts.map((item) => {
                const meta = LEVEL_META[item.level] ?? LEVEL_META.novice;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border/75 bg-muted/15 px-3.5 py-2.5 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                        <p className="text-[11px] text-muted-foreground">{item.attemptsCount} lượt đánh giá</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge variant={meta.variant}>{meta.label}</StatusBadge>
                        <span className="w-10 text-right text-sm font-bold tabular-nums text-foreground">
                          {item.score}%
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn('h-full rounded-full transition-[width] duration-500', meta.bar)}
                        style={{ width: `${Math.min(100, item.score)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
