import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { motion, useReducedMotion } from 'framer-motion';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { StatusBadge } from '@/components/StatusBadge';
import { DataTablePage } from '@/components/DataTablePage';
import { fadeUp, pickVariants, staggerContainer } from '@/lib/motion';

import type { Mastery } from '@/services/mastery/types';
import { listPlans } from '@/services/planning';
import { exportMasteryReport } from '@/services/mastery';

import { HeroBanner } from './components/HeroBanner';
import { NextBestActionCard } from './components/NextBestActionCard';
import { ActivityChartCard, type ActivityPoint } from './components/ActivityChartCard';
import { RecentActivityCard, type StudentActivityEntry } from './components/RecentActivityCard';
import { DashboardMasteryOverview } from './components/DashboardMasteryOverview';
import {
  dashboardMockEnabled,
  mockPlan,
  mockReportEntries,
} from './dashboard.mock';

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
        {/* Subtle layered radial gradients for Colorful Modern EdTech atmosphere */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl bg-[radial-gradient(60%_40%_at_12%_8%,rgba(139,197,248,0.16),transparent_70%),radial-gradient(50%_40%_at_90%_20%,rgba(169,154,245,0.12),transparent_70%)] dark:bg-[radial-gradient(60%_40%_at_12%_8%,rgba(79,143,232,0.14),transparent_70%),radial-gradient(50%_40%_at_90%_20%,rgba(169,154,245,0.10),transparent_70%)]"
        />

        <motion.div
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          className="flex flex-col gap-6"
        >
          <motion.div variants={itemVariants}>
            <HeroBanner name={user?.fullName ?? ''} onStart={() => navigate(PATHS.student.planner)} />
          </motion.div>

          <motion.div variants={itemVariants}>
            <NextBestActionCard />
          </motion.div>

          <motion.div variants={itemVariants}>
            <DashboardMasteryOverview />
          </motion.div>

          <motion.div variants={itemVariants} className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ActivityChartCard data={activitySeries} />
            </div>
            <div className="lg:col-span-5">
              <RecentActivityCard items={recentActivity} />
            </div>
          </motion.div>

          <motion.div variants={itemVariants}>
            <h3 className="mb-3 font-bold text-foreground">Kế hoạch học tuần này</h3>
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
