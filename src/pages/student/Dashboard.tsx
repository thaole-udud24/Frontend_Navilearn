import { lazy, Suspense, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BookOpen, Compass, RefreshCw, Target, PlayCircle } from 'lucide-react';

import { AppShell, openStudentQuickTour } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { DataTablePage } from '@/components/DataTablePage';
import { fadeUp, pickVariants, staggerContainer } from '@/lib/motion';

import type { Mastery } from '@/services/mastery/types';
import { listPlans } from '@/services/planning';
import { exportMasteryReport } from '@/services/mastery';

import { HeroBanner } from './components/HeroBanner';
import { NextBestActionCard } from './components/NextBestActionCard';
import type { ActivityPoint } from './components/ActivityChartCard';
import { RecentActivityCard, type StudentActivityEntry } from './components/RecentActivityCard';
import {
  dashboardMockEnabled,
  mockPlan,
  mockReportEntries,
} from './dashboard.mock';

// recharts (vendor-charts, ~135 kB gzip) is the single biggest dependency these two widgets pull
// in — lazy-loading just them keeps it out of the dashboard's critical-path JS; the rest of the
// page (hero, next-best-action, weekly plan) paints immediately while these fill in behind a
// skeleton that matches DashboardMasteryOverview's own isLoading placeholder.
const DashboardMasteryOverview = lazy(() =>
  import('./components/DashboardMasteryOverview').then((m) => ({ default: m.DashboardMasteryOverview })),
);
const ActivityChartCard = lazy(() =>
  import('./components/ActivityChartCard').then((m) => ({ default: m.ActivityChartCard })),
);

function ChartSkeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl border border-border bg-card/60 ${className ?? 'h-32'}`} />;
}

const conceptName = (c: Mastery['concept'] | null) =>
  !c ? 'Kiến thức đã xoá' : typeof c === 'string' ? c : c.name;

const WEEKDAY_LABEL = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

interface WeeklySessionRow {
  id: string;
  subject: string;
  activity: string;
  deadline: string;
  progress: number;
  status: 'success' | 'warning' | 'danger' | 'info';
  statusLabel: string;
}

const SESSION_STATUS_LABEL: Record<string, { status: WeeklySessionRow['status']; label: string }> = {
  done: { status: 'success', label: 'Hoàn thành' },
  planned: { status: 'info', label: 'Đang thực hiện' },
  missed: { status: 'danger', label: 'Quá hạn' },
  cancelled: { status: 'warning', label: 'Đã hủy' },
};

export default function StudentDashboard() {
  const queryClient = useQueryClient();
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  const { data: reportEntries } = useQuery({
    queryKey: ['dashboard-mastery-report'],
    queryFn: () =>
      dashboardMockEnabled
        ? Promise.resolve(mockReportEntries)
        : exportMasteryReport({}),
  });

  const { data: plansRes } = useQuery({
    queryKey: ['dashboard-plans', 'active'],
    queryFn: () =>
      dashboardMockEnabled
        ? Promise.resolve({
            success: true as const,
            data: [mockPlan],
            message: 'OK',
          })
        : listPlans({ status: 'active', limit: 20 }),
  });
  const activePlan = plansRes?.data?.[0];

  const activitySeries = useMemo<ActivityPoint[]>(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      d.setHours(0, 0, 0, 0);
      return d;
    });
    const buckets = days.map((d) => ({
      day: WEEKDAY_LABEL[d.getDay()],
      studied: 0,
      practiced: 0,
      key: d.getTime(),
    }));
    (reportEntries ?? []).forEach((entry) => {
      entry.history.forEach((h) => {
        if (!h.at) return;
        const at = new Date(h.at);
        at.setHours(0, 0, 0, 0);
        const bucket = buckets.find((b) => b.key === at.getTime());
        if (!bucket) return;
        if (h.reason === 'content_completed') bucket.studied += 1;
        else bucket.practiced += 1;
      });
    });
    return buckets.map(({ day, studied, practiced }) => ({ day, studied, practiced }));
  }, [reportEntries]);

  const recentActivity = useMemo<StudentActivityEntry[]>(() => {
    const events: { text: string; at: Date; status: StudentActivityEntry['status']; label: string }[] = [];
    (reportEntries ?? []).forEach((entry) => {
      entry.history.forEach((h) => {
        if (!h.at) return;
        if (h.reason === 'content_completed') {
          events.push({
            text: `Hoàn thành nội dung ${conceptName(entry.concept)}`,
            at: new Date(h.at),
            status: 'success',
            label: 'Hoàn thành',
          });
        } else if (h.reason === 'initial_grading' || h.reason === 'regrade') {
          events.push({
            text: `Làm bài ${conceptName(entry.concept)} — đạt ${h.score}%`,
            at: new Date(h.at),
            status: 'info',
            label: 'Cập nhật',
          });
        }
      });
    });
    return events
      .sort((a, b) => b.at.getTime() - a.at.getTime())
      .slice(0, 5)
      .map((e, i) => ({
        id: String(i),
        text: e.text,
        time: e.at.toLocaleDateString('vi-VN'),
        status: e.status,
        statusLabel: e.label,
      }));
  }, [reportEntries]);

  const weeklySessions = useMemo<WeeklySessionRow[]>(() => {
    if (!activePlan) return [];
    return activePlan.sessions.map((s) => {
      const meta = SESSION_STATUS_LABEL[s.status] ?? SESSION_STATUS_LABEL.planned;
      return {
        id: s._id,
        subject: activePlan.title,
        activity: `Buổi học (${s.durationMin} phút)`,
        deadline: new Date(s.startAt).toLocaleDateString('vi-VN'),
        progress: s.status === 'done' ? 100 : s.status === 'planned' ? 0 : 50,
        status: meta.status,
        statusLabel: meta.label,
      };
    });
  }, [activePlan]);

  const columns: ColumnDef<WeeklySessionRow>[] = useMemo(
    () => [
      { accessorKey: 'subject', header: 'Kế hoạch', meta: { enableColumnSearch: true } },
      { accessorKey: 'activity', header: 'Hoạt động' },
      { accessorKey: 'deadline', header: 'Ngày' },
      {
        accessorKey: 'progress',
        header: 'Tiến độ',
        cell: ({ getValue }) => (
          <div className="h-2 w-28 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${getValue<number>()}%` }} />
          </div>
        ),
      },
      {
        accessorKey: 'statusLabel',
        header: 'Trạng thái',
        meta: { filterOptions: ['Hoàn thành', 'Đang thực hiện', 'Quá hạn', 'Đã hủy'] },
        cell: ({ row }) => (
          <StatusBadge variant={row.original.status}>{row.original.statusLabel}</StatusBadge>
        ),
      },
    ],
    [],
  );

  const containerVariants = pickVariants(!!reduced, staggerContainer);
  const itemVariants = pickVariants(!!reduced, fadeUp);

  return (
    <AppShell
      menu={studentMenu}
      title="Trang chủ"
      breadcrumb={['Trang chủ', 'Tổng quan']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="relative">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          className="flex flex-col gap-6"
        >
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={openStudentQuickTour}>
              <Compass className="h-4 w-4" /> Xem lại hướng dẫn
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => void queryClient.refetchQueries({ type: 'active' })}>
              <RefreshCw className="h-4 w-4" /> Làm mới
            </Button>
          </div>
          {/* Bento Row 1: Welcome Hero + Next Best Action */}
          <motion.div variants={itemVariants} className="grid items-stretch gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <HeroBanner
                name={user?.fullName ?? ''}
                activePlanTitle={activePlan?.title}
                onStart={() => navigate(PATHS.student.planner)}
                onPractice={() => navigate(PATHS.student.practice)}
              />
            </div>
            <div className="lg:col-span-5">
              <NextBestActionCard />
            </div>
          </motion.div>

          {!activePlan && (
            <motion.div
              variants={itemVariants}
              className="rounded-2xl border border-primary/25 bg-primary/5 p-5 shadow-card"
            >
              <div className="mb-4">
                <h2 className="text-base font-bold text-foreground">Bắt đầu nhanh trong 3 bước</h2>
                <p className="text-xs text-muted-foreground">
                  Thiết lập lần đầu để hệ thống tự động lập lộ trình học và gợi ý ôn tập cho bạn.
                </p>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {[
                  {
                    step: '01',
                    title: 'Thêm môn học',
                    desc: 'Chọn môn từ danh mục hoặc tạo môn riêng của bạn.',
                    icon: BookOpen,
                    path: PATHS.student.courses,
                    cta: 'Môn học của tôi',
                  },
                  {
                    step: '02',
                    title: 'Tạo mục tiêu & lộ trình',
                    desc: 'Nhập kỳ thi, điểm mục tiêu và thời gian học mỗi ngày.',
                    icon: Target,
                    path: PATHS.student.planner,
                    cta: 'Mục tiêu ôn thi',
                  },
                  {
                    step: '03',
                    title: 'Học theo buổi Hôm nay',
                    desc: 'Mở bài học, làm trắc nghiệm và ôn thẻ ghi nhớ.',
                    icon: PlayCircle,
                    path: PATHS.student.today,
                    cta: 'Đi tới Hôm nay',
                  },
                ].map((item) => {
                  const StepIcon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-extrabold text-primary">
                          {item.step}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                            <StepIcon className="h-4 w-4 text-primary" />
                            <span>{item.title}</span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full justify-between"
                        onClick={() => navigate(item.path)}
                      >
                        <span>{item.cta}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          <motion.div variants={itemVariants}>
            <Suspense fallback={<ChartSkeleton className="h-80" />}>
              <DashboardMasteryOverview />
            </Suspense>
          </motion.div>

          <motion.div variants={itemVariants} className="grid items-stretch gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Suspense fallback={<ChartSkeleton className="h-full min-h-[280px]" />}>
                <ActivityChartCard data={activitySeries} />
              </Suspense>
            </div>
            <div className="lg:col-span-5">
              <RecentActivityCard items={recentActivity} />
            </div>
          </motion.div>

          <motion.div variants={itemVariants}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-foreground">Kế hoạch học tuần này</h3>
                {activePlan && (
                  <p className="text-xs text-muted-foreground">
                    {activePlan.title} ·{' '}
                    {weeklySessions.filter((s) => s.status === 'success').length}/{weeklySessions.length} buổi hoàn thành
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigate(PATHS.student.planner)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
              >
                <span>Mở Lộ trình học</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <DataTablePage
              columns={columns}
              data={weeklySessions}
              getRowId={(r) => r.id}
              searchPlaceholder="Tìm theo: Kế hoạch, Hoạt động…"
              emptyLabel={
                activePlan ? 'Chưa có buổi học nào' : 'Chưa có kế hoạch học tập — hãy tạo một kế hoạch mới'
              }
            />
          </motion.div>
        </motion.div>
      </div>
    </AppShell>
  );
}
