import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Brain, Eye, EyeOff, Layers, Play, ShieldAlert } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { useSelectedSubject } from '@/hooks/useSubjectStore';
import { SubjectFilterPill } from '@/components/GlobalSubjectFilter';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTablePage } from '@/components/DataTablePage';
import { StatusBadge } from '@/components/StatusBadge';
import { CardArtwork } from '@/components/CardArtwork';
import { ListSkeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { cardStateKeys, listDueCards, listSuspendedCards, reviewCard, unsuspendCard } from '@/services/card-state';
import { invalidateStudyActivity } from '@/services/account';
import type { DueCardState, ReviewGrade } from '@/services/card-state/types';
import { describeApiError } from '@/services/apiError';

const ALL_DECKS_ID = '__all__';

interface DeckGroup {
  id: string;
  title: string;
  cards: DueCardState[];
  totalCount: number;
  newCount: number;
  reviewCount: number;
  previewFront: string;
}

function previewNextInterval(card: DueCardState | undefined, grade: ReviewGrade): string {
  if (grade === 'again') return 'sẽ hiện lại hôm nay';
  const cur = Math.max(card?.intervalDays ?? 0, 1);
  const ef = card?.easeFactor ?? 2.5;
  if (grade === 'hard') return `${Math.max(1, Math.round(cur * 1.2))} ngày`;
  if (grade === 'good') return `${card?.reps ? Math.max(3, Math.round(cur * ef)) : 3} ngày`;
  return `${card?.reps ? Math.max(7, Math.round(cur * ef * 1.3)) : 7} ngày`;
}

const GRADE_META: Array<{ grade: ReviewGrade; label: string; accent: string }> = [
  { grade: 'again', label: 'Quên', accent: 'border-danger/30 hover:border-danger hover:bg-danger/5' },
  { grade: 'hard', label: 'Khó', accent: 'border-warning/40 hover:border-warning hover:bg-warning/5' },
  { grade: 'good', label: 'Tốt', accent: 'border-primary/30 hover:border-primary hover:bg-primary/5' },
  { grade: 'easy', label: 'Dễ', accent: 'border-success/40 hover:border-success hover:bg-success/5' },
];

export function FlashcardReviewContent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { selectedSubjectId } = useSelectedSubject();
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [queue, setQueue] = useState<DueCardState[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [totalDue, setTotalDue] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: cardStateKeys.due({ subjectId: selectedSubjectId ?? undefined }),
    queryFn: () => listDueCards({ limit: 200, subjectId: selectedSubjectId ?? undefined }),
  });

  // Reset active popup when subject filter changes.
  useEffect(() => {
    setSelectedDeckId(null);
    setQueue([]);
    setTotalDue(0);
    setFlipped(false);
  }, [selectedSubjectId]);

  const decks = useMemo<DeckGroup[]>(() => {
    if (!data?.length) return [];
    const map = new Map<string, DeckGroup>();
    data.forEach((item) => {
      const id = typeof item.deck === 'string' ? item.deck : item.deck?._id ?? 'default';
      const title =
        typeof item.deck === 'string'
          ? 'Bộ thẻ ôn tập'
          : item.deck?.title ?? 'Bộ thẻ ôn tập';
      const existing = map.get(id);
      if (existing) {
        existing.cards.push(item);
        existing.totalCount += 1;
        if (item.status === 'new') existing.newCount += 1;
        else existing.reviewCount += 1;
      } else {
        map.set(id, {
          id,
          title,
          cards: [item],
          totalCount: 1,
          newCount: item.status === 'new' ? 1 : 0,
          reviewCount: item.status === 'new' ? 0 : 1,
          previewFront: item.card?.front ?? '',
        });
      }
    });
    return Array.from(map.values());
  }, [data]);

  const startDeck = (deckId: string) => {
    const cards =
      deckId === ALL_DECKS_ID
        ? data ?? []
        : decks.find((d) => d.id === deckId)?.cards ?? [];
    setSelectedDeckId(deckId);
    setQueue(cards);
    setTotalDue(cards.length);
    setFlipped(false);
  };

  const closeDeck = () => {
    setSelectedDeckId(null);
    setQueue([]);
    setTotalDue(0);
    setFlipped(false);
  };

  const current = queue[0];
  const reviewedCount = totalDue - queue.length;
  const newCount = useMemo(() => queue.filter((c) => c.status === 'new').length, [queue]);
  const reviewCount = useMemo(() => queue.filter((c) => c.status !== 'new').length, [queue]);

  const totalAllDue = data?.length ?? 0;
  const totalAllNew = useMemo(() => (data ?? []).filter((c) => c.status === 'new').length, [data]);
  const totalAllReview = totalAllDue - totalAllNew;

  const activeDeckTitle = useMemo(() => {
    if (selectedDeckId === ALL_DECKS_ID) return 'Tất cả bộ thẻ đến hạn';
    if (selectedDeckId) {
      return decks.find((d) => d.id === selectedDeckId)?.title ?? 'Bộ thẻ ôn tập';
    }
    return 'Thẻ ghi nhớ';
  }, [selectedDeckId, decks]);

  const reviewMutation = useMutation({
    mutationFn: (grade: ReviewGrade) => reviewCard(current.card._id, grade),
    onSuccess: (updated) => {
      if (updated.status === 'suspended') {
        toast('Thẻ này bị sai nhiều lần và đã chuyển sang Thẻ khó');
      }
      setQueue((q) => q.slice(1));
      setFlipped(false);
      queryClient.invalidateQueries({ queryKey: cardStateKeys.all });
      void invalidateStudyActivity(queryClient);
    },
    onError: (err) => toast.error(describeApiError(err, 'Không ghi nhận được kết quả ôn thẻ')),
  });

  // WP-16 (BR-N11.2) — "Thẻ khó"
  const { data: suspendedCards } = useQuery({
    queryKey: [...cardStateKeys.all, 'suspended', selectedSubjectId],
    queryFn: () => listSuspendedCards(selectedSubjectId ?? undefined),
  });
  const unsuspendMutation = useMutation({
    mutationFn: (cardId: string) => unsuspendCard(cardId),
    onSuccess: () => {
      toast.success('Đã gỡ treo thẻ');
      queryClient.invalidateQueries({ queryKey: cardStateKeys.all });
    },
    onError: (err) => toast.error(describeApiError(err, 'Không gỡ treo được thẻ này')),
  });

  const columns = useMemo<ColumnDef<DeckGroup>[]>(
    () => [
      {
        id: 'title',
        accessorKey: 'title',
        header: 'Bộ thẻ ghi nhớ',
        size: 320,
        meta: { enableColumnSearch: true },
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => startDeck(row.original.id)}
            className="flex min-w-0 items-center gap-2.5 text-left font-semibold text-foreground transition-colors hover:text-primary"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Layers className="h-4 w-4" />
            </span>
            <span className="truncate">{row.original.title}</span>
          </button>
        ),
      },
      {
        id: 'totalCount',
        accessorKey: 'totalCount',
        header: 'Đến hạn',
        size: 110,
        cell: ({ row }) => (
          <StatusBadge variant="info">{row.original.totalCount} thẻ</StatusBadge>
        ),
      },
      {
        id: 'newCount',
        accessorKey: 'newCount',
        header: 'Thẻ mới',
        size: 100,
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-foreground">{row.original.newCount}</span>
        ),
      },
      {
        id: 'reviewCount',
        accessorKey: 'reviewCount',
        header: 'Cần ôn lại',
        size: 110,
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums text-muted-foreground">{row.original.reviewCount}</span>
        ),
      },
      {
        id: 'previewFront',
        accessorKey: 'previewFront',
        header: 'Thẻ tiêu biểu',
        size: 260,
        cell: ({ row }) => (
          <span className="block max-w-[260px] truncate text-xs text-muted-foreground">
            {row.original.previewFront || '—'}
          </span>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data],
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Stable header toolbar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-foreground">Ôn thẻ ghi nhớ</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Chọn một bộ thẻ trong bảng để mở cửa sổ ôn tập lặp lại ngắt quãng.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <SubjectFilterPill />
          {totalAllDue > 0 && (
            <Button type="button" size="sm" onClick={() => startDeck(ALL_DECKS_ID)}>
              <Play className="h-3.5 w-3.5" /> Ôn tất cả ({totalAllDue})
            </Button>
          )}
        </div>
      </div>

      {/* WP-16: "Thẻ khó" */}
      {!!suspendedCards?.length && (
        <div className="rounded-card border border-warning/30 bg-warning/5 p-3.5">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <ShieldAlert className="h-4 w-4 text-warning" /> Thẻ khó ({suspendedCards.length})
          </p>
          <ul className="flex flex-col gap-1.5">
            {suspendedCards.map((s) => (
              <li
                key={s._id}
                className="flex items-center justify-between gap-2 rounded-control bg-card px-3 py-2 text-sm"
              >
                <span className="truncate text-foreground">{s.card.front}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={unsuspendMutation.isPending}
                  onClick={() => unsuspendMutation.mutate(s.card._id)}
                >
                  Gỡ treo
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isLoading && <ListSkeleton rows={3} />}

      {!isLoading && totalAllDue === 0 && (
        <Card tone="learning" artwork="flashcards" className="flex flex-col items-center gap-3 py-16 text-center">
          <Brain className="relative z-10 h-10 w-10 text-[var(--brand-primary)]" />
          <p className="relative z-10 text-sm text-muted-foreground">Không có thẻ nào đến hạn ôn hôm nay.</p>
          <Button type="button" variant="outline" size="sm" className="relative z-10" onClick={() => navigate(PATHS.student.practiceHub)}>
            Quay lại Luyện tập
          </Button>
        </Card>
      )}

      {!isLoading && totalAllDue > 0 && (
        <>
          {/* 3 Clean Blue & White KPI Cards with subtle Artwork */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card tone="overview" artwork="flashcards" className="px-5 py-4">
              <p className="relative z-10 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Bộ thẻ đến hạn
              </p>
              <p className="relative z-10 mt-1.5 text-2xl font-extrabold tabular-nums text-foreground">
                {decks.length}
              </p>
            </Card>
            <Card tone="overview" artwork="lightbulb" className="px-5 py-4">
              <p className="relative z-10 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Thẻ mới
              </p>
              <p className="relative z-10 mt-1.5 text-2xl font-extrabold tabular-nums text-foreground">
                {totalAllNew}
              </p>
            </Card>
            <Card tone="overview" artwork="medal" className="px-5 py-4">
              <p className="relative z-10 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Thẻ cần ôn lại
              </p>
              <p className="relative z-10 mt-1.5 text-2xl font-extrabold tabular-nums text-foreground">
                {totalAllReview}
              </p>
            </Card>
          </div>

          {/* Compact Deck Table */}
          <DataTablePage<DeckGroup>
            columns={columns}
            data={decks}
            getRowId={(r) => r.id}
            searchPlaceholder="Tìm theo tên bộ thẻ…"
            emptyLabel="Không có bộ thẻ nào đến hạn"
            rowActions={[
              {
                key: 'study',
                label: 'Bắt đầu ôn',
                icon: <Play className="h-4 w-4" />,
                onSelect: (deck) => startDeck(deck.id),
              },
            ]}
          />
        </>
      )}

      {/* Popup Study Session Dialog */}
      <Dialog open={selectedDeckId !== null} onOpenChange={(open) => !open && closeDeck()}>
        <DialogContent size="xl" className="tw-scope">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <div>
                <DialogTitle>{activeDeckTitle}</DialogTitle>
                {current && (
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    Thẻ {reviewedCount + 1} / {totalDue} · Mới: {newCount} · Ôn: {reviewCount}
                  </p>
                )}
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                Lặp lại ngắt quãng
              </span>
            </div>
          </DialogHeader>

          <DialogBody className="space-y-4">
            {totalDue > 0 && !current ? (
              <div className="flex flex-col items-center gap-3 py-12 text-center">
                <Brain className="h-10 w-10 text-success" />
                <p className="text-base font-semibold text-foreground">
                  Đã ôn xong {totalDue}/{totalDue} thẻ trong bộ này!
                </p>
                <Button type="button" size="sm" onClick={closeDeck}>
                  Đóng cửa sổ
                </Button>
              </div>
            ) : current ? (
              <>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${Math.max(4, Math.round(((reviewedCount + 1) / totalDue) * 100))}%` }}
                  />
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setFlipped((f) => !f)}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      setFlipped((f) => !f);
                    }
                  }}
                  className={cn(
                    'group relative flex min-h-[250px] w-full cursor-pointer flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border p-8 text-center transition-all duration-200',
                    flipped
                      ? 'border-primary/40 bg-primary/[0.04]'
                      : 'border-border bg-card',
                  )}
                >
                  <CardArtwork variant="flashcards" tone="overview" />
                  <span
                    className={cn(
                      'relative z-10 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider',
                      flipped
                        ? 'border-primary/30 bg-primary/10 text-primary'
                        : 'border-border/70 bg-muted/60 text-muted-foreground',
                    )}
                  >
                    {flipped ? 'Mặt sau · Đáp án' : 'Mặt trước'}
                  </span>
                  <p className="relative z-10 max-w-2xl text-xl font-bold leading-snug text-foreground sm:text-2xl">
                    {flipped ? current.card.back : current.card.front}
                  </p>
                  <span className="relative z-10 text-xs text-muted-foreground">
                    Chạm hoặc bấm nút bên dưới để {flipped ? 'quay lại câu hỏi' : 'xem đáp án và đánh giá mức độ ghi nhớ'}.
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFlipped((f) => !f);
                    }}
                  >
                    {flipped ? (
                      <>
                        <EyeOff className="h-4 w-4" /> Ẩn đáp án
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4" /> Hiện đáp án
                      </>
                    )}
                  </Button>
                </div>

                <div className="flex flex-col gap-2">
                  <p className="text-sm font-semibold text-foreground">Bạn nhớ thẻ này thế nào?</p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {GRADE_META.map(({ grade, label, accent }) => (
                      <button
                        key={grade}
                        type="button"
                        disabled={!flipped || reviewMutation.isPending}
                        onClick={() => reviewMutation.mutate(grade)}
                        className={cn(
                          'flex flex-col items-start justify-center gap-1 rounded-xl border bg-card px-4 py-3 text-left shadow-sm transition-all',
                          flipped
                            ? `cursor-pointer ${accent}`
                            : 'cursor-not-allowed border-border opacity-60',
                        )}
                      >
                        <span
                          className={cn(
                            'text-sm font-bold',
                            grade === 'again' ? 'text-danger' : 'text-foreground',
                          )}
                        >
                          {label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {previewNextInterval(current, grade)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : null}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function FlashcardReviewPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  return (
    <AppShell
      menu={studentMenu}
      title="Thẻ ghi nhớ"
      breadcrumb={['Trang chủ', 'Luyện tập', 'Ôn thẻ ghi nhớ']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <FlashcardReviewContent />
    </AppShell>
  );
}
