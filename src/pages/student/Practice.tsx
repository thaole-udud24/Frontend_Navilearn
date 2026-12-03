import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { PlayCircle, Zap } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { useSelectedSubject } from '@/hooks/useSubjectStore';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { Button } from '@/components/ui/button';
import { ConceptSelect } from '@/components/ConceptSelect';
import { SubjectFilterPill } from '@/components/GlobalSubjectFilter';
import { DataTablePage } from '@/components/DataTablePage';
import { listAssessmentConfigs } from '@/services/assessment-config';
import type { AssessmentConfig } from '@/services/assessment-config/types';
import { listAssessments, startAssessment, startQuickQuiz } from '@/services/assessment';
import { AssessmentDialog } from './components/AssessmentDialog';
import type { ApiError } from '@/services/apiError';

function PracticeQuizContent() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedSubjectId } = useSelectedSubject();
  const concept = searchParams.get('concept') ?? '';
  const [openId, setOpenId] = useState<string | null>(null);

  const { data: submittedRes } = useQuery({
    queryKey: ['practice-submitted-attempts', selectedSubjectId ?? 'all'],
    queryFn: () =>
      listAssessments({
        status: 'submitted',
        limit: 200,
        subjectId: selectedSubjectId ?? undefined,
      }),
  });

  const bestScoreByConfig = useMemo(() => {
    const map = new Map<string, number>();
    (submittedRes?.data ?? []).forEach((a) => {
      if (a.score == null) return;
      const prev = map.get(a.assessmentConfig);
      if (prev == null || a.score > prev) map.set(a.assessmentConfig, Math.round(a.score));
    });
    return map;
  }, [submittedRes]);

  const startMutation = useMutation({
    mutationFn: (configId: string) => startAssessment(configId),
    onSuccess: (attempt) => setOpenId(attempt._id),
    onError: (err) =>
      toast.error((err as ApiError).message || 'Không thể bắt đầu luyện tập — có thể bạn đã làm hết số lần cho phép'),
  });

  const quickQuizMutation = useMutation({
    mutationFn: () => startQuickQuiz({ concept: concept || undefined, count: 5 }),
    onSuccess: (attempt) => setOpenId(attempt._id),
    onError: (err) =>
      toast.error((err as ApiError).message || 'Chưa có câu hỏi khả dụng cho kiến thức này'),
  });

  const columns: ColumnDef<AssessmentConfig>[] = useMemo(
    () => [
      { accessorKey: 'title', header: 'Tên đề bài' },
      { id: 'questionCount', header: 'Số câu hỏi', cell: ({ row }) => row.original.questions.length },
      { accessorKey: 'passScore', header: 'Điểm đạt', cell: ({ getValue }) => `${getValue<number>()}%` },
      {
        accessorKey: 'timeLimitMinutes',
        header: 'Thời gian',
        cell: ({ getValue }) => {
          const minutes = getValue<number>();
          return minutes ? `${minutes} phút` : 'Không giới hạn';
        },
      },
      {
        id: 'bestScore',
        header: 'Kết quả',
        cell: ({ row }) => {
          const best = bestScoreByConfig.get(row.original._id);
          return best != null ? (
            <span className="inline-flex whitespace-nowrap rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
              Cao nhất: {best}%
            </span>
          ) : (
            <span className="inline-flex whitespace-nowrap rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              Chưa làm
            </span>
          );
        },
      },
    ],
    [bestScoreByConfig],
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Trắc nghiệm luyện tập</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Làm lại không giới hạn số lần. Xem kết quả và lời giải chi tiết ngay sau khi nộp.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SubjectFilterPill />
          <div className="w-64">
            <ConceptSelect
              value={concept}
              onChange={(v) => {
                const next = new URLSearchParams(searchParams);
                if (v) next.set('concept', v);
                else next.delete('concept');
                setSearchParams(next, { replace: true });
              }}
              placeholder="Lọc theo kiến thức (tất cả)"
            />
          </div>
          {concept && (
            <Button
              type="button"
              size="sm"
              disabled={quickQuizMutation.isPending}
              onClick={() => quickQuizMutation.mutate()}
            >
              <Zap className="h-4 w-4" />
              {quickQuizMutation.isPending ? 'Đang tạo đề…' : 'Luyện nhanh 5 câu'}
            </Button>
          )}
        </div>
      </div>

      <DataTablePage<AssessmentConfig>
        key={`${concept}:${selectedSubjectId ?? 'all'}`}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm theo tên đề bài…"
        emptyLabel={`Chưa có đề luyện tập nào khả dụng${concept ? ' cho kiến thức này' : ''}`}
        fetcher={async ({ page, pageSize, search }) => {
          const res = await listAssessmentConfigs({
            page: 1,
            limit: 100,
            kind: 'practice',
            status: 'active',
            concept: concept || undefined,
            subjectId: selectedSubjectId ?? undefined,
          });
          const filtered = search
            ? res.data.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))
            : res.data;
          const start = (page - 1) * pageSize;
          return { data: filtered.slice(start, start + pageSize), total: filtered.length };
        }}
        rowActions={[
          {
            key: 'start',
            label: 'Luyện ngay',
            icon: <PlayCircle className="h-4 w-4" />,
            onSelect: (row) => startMutation.mutate(row._id),
          },
        ]}
      />

      <AssessmentDialog assessmentId={openId} open={!!openId} onClose={() => setOpenId(null)} />
    </>
  );
}

export default function PracticePage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  return (
    <AppShell
      menu={studentMenu}
      title="Luyện tập"
      breadcrumb={['Trang chủ', 'Luyện tập', 'Trắc nghiệm']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <PracticeQuizContent />
    </AppShell>
  );
}
