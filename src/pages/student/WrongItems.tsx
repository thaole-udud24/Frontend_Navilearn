import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { BookOpen, CheckCircle2, PlayCircle } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { useSelectedSubject } from '@/hooks/useSubjectStore';
import { SubjectFilterPill } from '@/components/GlobalSubjectFilter';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { Button } from '@/components/ui/button';
import { ConceptSelect } from '@/components/ConceptSelect';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { StatusBadge } from '@/components/StatusBadge';
import { DataTablePage } from '@/components/DataTablePage';
import { EmptyValue } from '@/components/DetailView';
import { listWrongItems, markWrongItemMastered, wrongItemKeys } from '@/services/wrong-item';
import type { WrongItem, WrongItemStatus } from '@/services/wrong-item/types';
import { startRetryWrongItems } from '@/services/assessment';
import { AssessmentDialog } from './components/AssessmentDialog';
import { describeApiError } from '@/services/apiError';

type StatusFilter = 'open' | 'mastered' | 'all';

function formatShortDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

export function WrongItemsContent() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedSubjectId } = useSelectedSubject();
  const subject = selectedSubjectId ?? searchParams.get('subject') ?? '';
  const concept = searchParams.get('concept') ?? '';
  const statusFilter = (searchParams.get('status') as StatusFilter) || 'open';

  const [openId, setOpenId] = useState<string | null>(null);
  const [remainingGroups, setRemainingGroups] = useState<string[][]>([]);
  const [explainRows, setExplainRows] = useState<WrongItem[]>([]);
  const [tableKey, setTableKey] = useState(0);

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    if (key === 'subject') next.delete('concept');
    setSearchParams(next, { replace: true });
  };

  const openCountFilters = {
    status: 'open' as const,
    subjectId: subject || undefined,
    concept: concept || undefined,
    limit: 100,
  };
  const { data: openCountRes } = useQuery({
    queryKey: [...wrongItemKeys.list(openCountFilters), 'count'],
    queryFn: () => listWrongItems(openCountFilters),
  });
  const openItems = useMemo(() => openCountRes?.data ?? [], [openCountRes]);
  const openCount = openCountRes?.meta?.total ?? openItems.length;

  const retryAllMutation = useMutation({
    mutationFn: async () => {
      if (concept) return { attempt: await startRetryWrongItems(concept), rest: [] };
      const groups = new Map<string, string[]>();
      const firstPage = await listWrongItems({ ...openCountFilters, page: 1 });
      const pageCount = Math.ceil((firstPage.meta?.total ?? firstPage.data.length) / openCountFilters.limit);
      const pages = await Promise.all(Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
        listWrongItems({ ...openCountFilters, page: index + 2 }),
      ));
      for (const item of [firstPage, ...pages].flatMap((page) => page.data)) {
        const key = typeof item.concept === 'string' ? item.concept : item.concept?._id;
        if (!key) continue;
        const group = groups.get(key) ?? [];
        group.push(item._id);
        groups.set(key, group);
      }
      const [first, ...rest] = groups.values();
      if (!first) throw new Error('Không có câu chưa khắc phục để luyện lại');
      return { attempt: await startRetryWrongItems(undefined, first), rest };
    },
    onSuccess: ({ attempt, rest }) => {
      setRemainingGroups(rest);
      setOpenId(attempt._id);
    },
    onError: (err) =>
      toast.error(
        describeApiError(err, 'Không thể bắt đầu luyện lại — hãy chọn một chủ đề cụ thể hoặc đánh dấu các câu cùng chủ đề'),
      ),
  });

  const nextGroupMutation = useMutation({
    mutationFn: (ids: string[]) => startRetryWrongItems(undefined, ids),
    onSuccess: (attempt) => {
      setRemainingGroups((groups) => groups.slice(1));
      setOpenId(attempt._id);
    },
    onError: (err) => toast.error(describeApiError(err, 'Không thể mở chủ đề tiếp theo')),
  });

  const retrySelectedMutation = useMutation({
    mutationFn: (ids: string[]) => startRetryWrongItems(undefined, ids),
    onSuccess: (attempt) => setOpenId(attempt._id),
    onError: (err) =>
      toast.error(
        describeApiError(err, 'Không thể luyện lại các câu đã chọn — hãy chọn các câu chưa khắc phục cùng một chủ đề'),
      ),
  });

  const masteredMutation = useMutation({
    mutationFn: (id: string) => markWrongItemMastered(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: wrongItemKeys.all });
      setTableKey((k) => k + 1);
      toast.success('Đã đánh dấu đã thành thạo');
    },
  });

  const columns: ColumnDef<WrongItem>[] = useMemo(
    () => [
      {
        id: 'question',
        header: 'Câu hỏi',
        cell: ({ row }) => {
          const q = typeof row.original.question === 'string' ? null : row.original.question;
          return <span className="font-medium text-foreground">{q?.text ?? 'Câu hỏi đã bị xoá'}</span>;
        },
      },
      {
        id: 'concept',
        header: 'Chủ đề',
        cell: ({ row }) => {
          const c = typeof row.original.concept === 'string' ? null : row.original.concept;
          return c?.name ?? <EmptyValue />;
        },
      },
      {
        accessorKey: 'wrongCount',
        header: 'Sai lần',
        cell: ({ getValue }) => <span className="font-bold text-danger">{getValue<number>()}</span>,
      },
      {
        accessorKey: 'lastWrongAt',
        header: 'Lần cuối',
        cell: ({ getValue }) => formatShortDate(getValue<string>()) ?? <EmptyValue />,
      },
      {
        accessorKey: 'status',
        header: 'Trạng thái',
        cell: ({ getValue }) => {
          const isOpen = getValue<string>() === 'open';
          return (
            <StatusBadge variant={isOpen ? 'danger' : 'success'}>
              {isOpen ? 'Chưa khắc phục' : 'Đã khắc phục'}
            </StatusBadge>
          );
        },
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Sổ câu sai</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Câu sai tự động lưu vào sổ khi kiểm tra. Làm đúng lại sẽ chuyển sang trạng thái Đã khắc phục.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <SubjectFilterPill />
          <Button
            type="button"
            disabled={openCount === 0 || retryAllMutation.isPending}
            onClick={() => retryAllMutation.mutate()}
          >
            <PlayCircle className="h-4 w-4" /> Làm lại tất cả câu sai
          </Button>
        </div>
      </div>

      {/* Filter Bar Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-card px-4 py-3 shadow-card">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-muted-foreground">Chủ đề:</label>
            <div className="w-52">
              <ConceptSelect
                value={concept}
                onChange={(v) => updateParam('concept', v)}
                placeholder="Tất cả chủ đề"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-muted-foreground">Trạng thái:</label>
            <Select value={statusFilter} onValueChange={(v) => updateParam('status', v)}>
              <SelectTrigger className="h-9 w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="tw-scope">
                <SelectItem value="open">Chưa khắc phục</SelectItem>
                <SelectItem value="mastered">Đã khắc phục</SelectItem>
                <SelectItem value="all">Tất cả</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <span className="inline-flex items-center rounded-full bg-danger/10 px-3 py-1 text-xs font-semibold text-danger">
          {openCount} câu chưa khắc phục
        </span>
      </div>

      <DataTablePage<WrongItem>
        key={`${subject}:${concept}:${statusFilter}:${tableKey}`}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm theo câu hỏi, chủ đề…"
        emptyLabel={
          concept || subject
            ? 'Không có câu sai nào khớp với bộ lọc hiện tại'
            : statusFilter === 'open'
              ? 'Sổ câu sai đang trống — bạn đã khắc phục hết các câu sai!'
              : 'Chưa có câu sai nào được ghi nhận'
        }
        fetcher={async ({ page, pageSize, search }) => {
          const res = await listWrongItems({
            status: statusFilter === 'all' ? undefined : (statusFilter as WrongItemStatus),
            subjectId: subject || undefined,
            concept: concept || undefined,
            limit: 100,
          });
          const q = search.trim().toLowerCase();
          const filtered = q
            ? res.data.filter((item) => {
                const qText = typeof item.question === 'string' ? '' : item.question?.text ?? '';
                const cName = typeof item.concept === 'string' ? '' : item.concept?.name ?? '';
                return qText.toLowerCase().includes(q) || cName.toLowerCase().includes(q);
              })
            : res.data;
          const start = (page - 1) * pageSize;
          return { data: filtered.slice(start, start + pageSize), total: filtered.length };
        }}
        rowActions={[
          {
            key: 'explain',
            label: 'Xem giải thích',
            icon: <BookOpen className="h-4 w-4" />,
            onSelect: (row) => setExplainRows([row]),
          },
          {
            key: 'retry',
            label: 'Làm lại câu này',
            icon: <PlayCircle className="h-4 w-4" />,
            hidden: (row) => row.status !== 'open',
            onSelect: (row) => retrySelectedMutation.mutate([row._id]),
          },
          {
            key: 'mastered',
            label: 'Đánh dấu đã khắc phục',
            icon: <CheckCircle2 className="h-4 w-4" />,
            hidden: (row) => row.status !== 'open',
            onSelect: (row) => masteredMutation.mutate(row._id),
          },
        ]}
        bulkActions={[
          {
            key: 'bulk-explain',
            label: 'Xem giải thích',
            onSelect: (rows) => setExplainRows(rows),
          },
          {
            key: 'bulk-retry',
            label: 'Làm lại câu đã chọn',
            onSelect: (rows) => retrySelectedMutation.mutate(rows.map((r) => r._id)),
          },
        ]}
      />

      <Dialog open={explainRows.length > 0} onOpenChange={(v) => !v && setExplainRows([])}>
        <DialogContent size="md" className="tw-scope max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Giải thích chi tiết ({explainRows.length} câu)</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            {explainRows.map((item) => {
              const q = typeof item.question === 'string' ? null : item.question;
              const c = typeof item.concept === 'string' ? null : item.concept;
              return (
                <div key={item._id} className="rounded-control border border-border bg-muted/30 p-3">
                  <p className="text-sm font-semibold text-foreground">{q?.text ?? 'Câu hỏi'}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Chủ đề: {c?.name ?? <EmptyValue />}</p>
                  <p className="mt-2 text-sm text-foreground">
                    {q?.explanation || 'Câu hỏi này chưa có lời giải chi tiết.'}
                  </p>
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setExplainRows([])}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AssessmentDialog
        key={openId}
        assessmentId={openId}
        open={!!openId}
        onContinue={remainingGroups.length ? () => nextGroupMutation.mutate(remainingGroups[0]) : undefined}
        continuing={nextGroupMutation.isPending}
        onClose={() => {
          if (nextGroupMutation.isPending) return;
          setOpenId(null);
          setRemainingGroups([]);
          queryClient.invalidateQueries({ queryKey: wrongItemKeys.all });
          setTableKey((k) => k + 1);
        }}
      />
    </div>
  );
}

export default function WrongItemsPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  return (
    <AppShell
      menu={studentMenu}
      title="Sổ câu sai"
      breadcrumb={['Trang chủ', 'Luyện tập', 'Sổ câu sai']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <WrongItemsContent />
    </AppShell>
  );
}
