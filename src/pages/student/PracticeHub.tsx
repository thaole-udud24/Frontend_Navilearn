import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertCircle, ArrowRight, BookOpen, Layers, Sparkles, XCircle, Zap } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { useSelectedSubject } from '@/hooks/useSubjectStore';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getCardStateStats } from '@/services/card-state';
import { listWrongItems } from '@/services/wrong-item';
import { listMasteries } from '@/services/mastery';
import { getPriorityQueue } from '@/services/adaptive';
import { startQuickQuiz } from '@/services/assessment';
import type { ApiError } from '@/services/apiError';
import { NextBestActionCard } from './components/NextBestActionCard';
import { AssessmentDialog } from './components/AssessmentDialog';
import { SubjectFilterPill } from '@/components/GlobalSubjectFilter';

/** Mini-dashboard "Tổng quan" của menu Luyện tập: tổng hợp số liệu & lối tắt, không lặp lại UI của các submenu con. */
export default function PracticeHubPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const { selectedSubjectId } = useSelectedSubject();
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [quickAssessmentId, setQuickAssessmentId] = useState<string | null>(null);

  const { data: cardStats } = useQuery({
    queryKey: ['practice-hub-card-stats', selectedSubjectId ?? 'all'],
    queryFn: () => getCardStateStats(undefined, selectedSubjectId ?? undefined),
  });

  const { data: wrongRes } = useQuery({
    queryKey: ['practice-hub-wrong-open', selectedSubjectId ?? 'all'],
    queryFn: () => listWrongItems({ status: 'open', page: 1, limit: 1, subjectId: selectedSubjectId ?? undefined }),
  });
  const wrongOpenCount = wrongRes?.meta?.total ?? 0;

  const { data: masteryRes } = useQuery({
    queryKey: ['practice-hub-masteries', selectedSubjectId ?? 'all'],
    queryFn: () => listMasteries({ page: 1, limit: 100, subjectId: selectedSubjectId ?? undefined }),
  });
  const needPracticeCount = (masteryRes?.data ?? []).filter((m) => m.level !== 'mastered').length;

  const { data: priorityQueue = [] } = useQuery({
    queryKey: ['practice-hub-priority-queue'],
    queryFn: () => getPriorityQueue(),
  });

  const quickQuizMutation = useMutation({
    mutationFn: () => startQuickQuiz({ count: 5 }),
    onSuccess: (attempt) => setQuickAssessmentId(attempt._id),
    onError: (err) => toast.error((err as ApiError)?.message || 'Chưa có câu hỏi nhanh khả dụng'),
  });

  return (
    <AppShell
      menu={studentMenu}
      title="Luyện tập"
      breadcrumb={['Trang chủ', 'Luyện tập', 'Tổng quan']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-foreground">Tổng quan luyện tập</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Theo dõi nhanh khối lượng cần ôn và khởi động ngay bài luyện tập phù hợp.
          </p>
        </div>
        <div className="shrink-0">
          <SubjectFilterPill />
        </div>
      </div>

      {/* Zone 1: 4 Mini-Dashboard KPI Cards (Icon on left, Artwork on right — never overlapping) */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card
          interactive
          tone="learning"
          artwork="books"
          onClick={() => navigate(PATHS.student.practice)}
          className="cursor-pointer p-5"
        >
          <div className="relative z-10 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#3D78C8] to-[#48BBD0] text-white shadow-sm">
              <BookOpen className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Chủ đề cần luyện</p>
          </div>
          <p className="relative z-10 mt-3 text-3xl font-extrabold tabular-nums text-foreground">{needPracticeCount}</p>
          <p className="relative z-10 mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
            <span>Mở Trắc nghiệm</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </p>
        </Card>

        <Card
          interactive
          tone="knowledge"
          artwork="flashcards"
          onClick={() => navigate(PATHS.student.flashcardReview)}
          className="cursor-pointer p-5"
        >
          <div className="relative z-10 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#5863C4] to-[#7D85D8] text-white shadow-sm">
              <Layers className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Thẻ đến hạn hôm nay</p>
          </div>
          <p className="relative z-10 mt-3 text-3xl font-extrabold tabular-nums text-foreground">{cardStats?.due ?? 0}</p>
          <p className="relative z-10 mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
            <span>Mở Ôn thẻ ghi nhớ</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </p>
        </Card>

        <Card
          interactive
          tone="danger"
          artwork="target"
          onClick={() => navigate(PATHS.student.wrongItems)}
          className="cursor-pointer p-5"
        >
          <div className="relative z-10 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#CC5B63] to-[#E67E84] text-white shadow-sm">
              <XCircle className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Câu sai chưa sửa</p>
          </div>
          <p className="relative z-10 mt-3 text-3xl font-extrabold tabular-nums text-foreground">{wrongOpenCount}</p>
          <p className="relative z-10 mt-2 inline-flex items-center gap-1 text-xs font-semibold text-danger">
            <span>Mở Sổ câu sai</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </p>
        </Card>

        <Card
          interactive
          tone="warning"
          artwork="checklist"
          onClick={() => setPriorityOpen(true)}
          className="cursor-pointer p-5"
        >
          <div className="relative z-10 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#CF8726] to-[#EAA944] text-white shadow-sm">
              <AlertCircle className="h-4.5 w-4.5" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Mục ôn ưu tiên</p>
          </div>
          <p className="relative z-10 mt-3 text-3xl font-extrabold tabular-nums text-foreground">{priorityQueue.length}</p>
          <p className="relative z-10 mt-2 inline-flex items-center gap-1 text-xs font-semibold text-foreground">
            <span>Xem hàng đợi BR-40</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </p>
        </Card>
      </div>

      {/* Zone 2: 7/5 Bento — Next Best Action + Quick Launchers (tools without dedicated submenus) */}
      <div className="mb-5 grid items-stretch gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <NextBestActionCard />
        </div>
        <Card className="flex h-full flex-col justify-between gap-3 p-5 lg:col-span-5">
          <div>
            <h2 className="text-base font-bold text-foreground">Luyện tập tức thì</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Khởi động nhanh bài kiểm tra phản xạ hoặc sinh câu hỏi với AI.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={quickQuizMutation.isPending}
              onClick={() => quickQuizMutation.mutate()}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 px-4 py-3 text-left transition-colors hover:bg-muted/50 disabled:opacity-60"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2389A8] to-[#5EA2EE] text-white shadow-sm">
                  <Zap className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {quickQuizMutation.isPending ? 'Đang tạo đề 5 câu…' : 'Câu hỏi nhanh (5 câu)'}
                  </p>
                  <p className="text-xs text-muted-foreground">Trắc nghiệm ngẫu nhiên kiểm tra phản xạ</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>

            <button
              type="button"
              onClick={() => navigate(PATHS.student.aiAssist)}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 px-4 py-3 text-left transition-colors hover:bg-muted/50"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#244F8C] to-[#4E88D9] text-white shadow-sm">
                  <Sparkles className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">Sinh câu hỏi bằng AI</p>
                  <p className="text-xs text-muted-foreground">Tạo bộ câu hỏi theo chủ đề bạn chọn</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
          </div>
        </Card>
      </div>

      {/* Zone 3: Priority Queue Inline Preview */}
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-foreground">Hàng đợi ôn tập ưu tiên</h2>
            <p className="text-xs text-muted-foreground">
              Các chủ đề yếu và sắp quá hạn được xếp hạng theo quy tắc BR-40.
            </p>
          </div>
          {priorityQueue.length > 4 && (
            <Button type="button" variant="outline" size="sm" onClick={() => setPriorityOpen(true)}>
              Xem tất cả ({priorityQueue.length})
            </Button>
          )}
        </div>
        {priorityQueue.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground">
            Chưa có mục ưu tiên — hãy làm một vài bài luyện tập hoặc đặt mục tiêu học tập.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {priorityQueue.slice(0, 4).map((item, idx) => (
              <div
                key={item.concept.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/15 px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {idx + 1}. {item.concept.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    Mastery: {item.masteryScore}% · {item.reason}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate(`${PATHS.student.practice}?concept=${item.concept.id}`)}
                >
                  Ôn ngay
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Dialog open={priorityOpen} onOpenChange={setPriorityOpen}>
        <DialogContent className="tw-scope max-w-lg">
          <DialogHeader>
            <DialogTitle>Hàng đợi ôn tập ưu tiên (BR-40)</DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto py-2">
            {priorityQueue.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Chưa có dữ liệu ưu tiên — hãy làm một vài bài luyện tập hoặc đặt mục tiêu học tập.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {priorityQueue.map((item, idx) => (
                  <li
                    key={item.concept.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {idx + 1}. {item.concept.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Mastery: {item.masteryScore}% · {item.reason}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setPriorityOpen(false);
                        navigate(`${PATHS.student.practice}?concept=${item.concept.id}`);
                      }}
                    >
                      Ôn ngay
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AssessmentDialog
        assessmentId={quickAssessmentId}
        open={!!quickAssessmentId}
        onClose={() => setQuickAssessmentId(null)}
      />
    </AppShell>
  );
}
