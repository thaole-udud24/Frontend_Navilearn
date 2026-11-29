
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/layouts/AppShell';
import { SubjectFilterPill } from '@/components/GlobalSubjectFilter';
import { useSelectedSubject } from '@/hooks/useSubjectStore';
import { useAuthStore } from '@/hooks/useAuth';
import { studentMenu } from '@/config/menu.student';
import { PATHS } from '@/routes/paths';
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
  const recentDays = time?.days.slice(-7) ?? [];
  const maxMinutes = Math.max(1, ...recentDays.map((day) => day.minutes));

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
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Báo cáo học tập</h1>
        <SubjectFilterPill />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-card border border-border bg-card p-5 shadow-card">
          <h2 className="mb-3 font-semibold">Thời gian từ lúc bắt đầu đến khi nộp bài</h2>
          {timeQuery.isLoading ? (
            <p>Đang tải…</p>
          ) : timeQuery.isError ? (
            <p role="alert">Không thể tải thống kê thời gian.</p>
          ) : (
            <>
              <p className="text-2xl font-bold">{time?.totalMinutes ?? 0} phút</p>
              <p className="mb-4 text-sm text-muted-foreground">
                Trong 30 ngày · {time?.submittedAttempts ?? 0} lượt nộp bài
              </p>
              <h3 className="mb-2 text-sm font-medium">7 ngày gần nhất</h3>
              <div className="space-y-2">
                {recentDays.map((day) => (
                  <div key={day.day} className="flex items-center gap-3 text-sm">
                    <span className="w-24 shrink-0">{day.day}</span>
                    <div className="h-3 flex-1 rounded-full bg-muted">
                      <div
                        className="h-3 rounded-full bg-primary"
                        style={{ width: `${(day.minutes / maxMinutes) * 100}%` }}
                      />
                    </div>
                    <span className="w-16 text-right">{day.minutes} phút</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="rounded-card border border-border bg-card p-5 shadow-card">
          <h2 className="mb-3 font-semibold">Tiến độ theo môn</h2>
          {progressQuery.isLoading ? (
            <p>Đang tải…</p>
          ) : progressQuery.isError ? (
            <p role="alert">Không thể tải báo cáo tiến độ.</p>
          ) : !progress?.assessedCount ? (
            <p>Chưa có kết quả đánh giá cho môn đang chọn.</p>
          ) : (
            <>
              <p className="mb-4 text-sm text-muted-foreground">
                {progress.assessedCount} kiến thức đã đánh giá ·
                Trung bình {progress.averageScore}%
              </p>
              <div className="space-y-2">
                {progress.concepts.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between gap-3 border-b border-border py-2 text-sm"
                  >
                    <span>{item.name}</span>
                    <span className="shrink-0 font-semibold">{item.score}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
