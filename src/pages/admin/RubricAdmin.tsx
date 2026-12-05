import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { describeApiError } from '@/services/apiError';
import { Ban, Eye, Pencil, RotateCcw, Trash2 } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { AddButton } from '@/components/ui/add-button';
import { Input } from '@/components/ui/input';
import { DetailFieldValue, FormField } from '@/components/DialogForm';
import { ConceptSelect } from '@/components/ConceptSelect';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { DataTablePage } from '@/components/DataTablePage';
import { PromptDialog } from '@/components/PromptDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { SourceBadge } from '@/components/SourceBadge';
import { getConcept } from '@/services/knowledge';
import {
  createRubric,
  exportRubrics,
  importRubrics,
  listRubrics,
  updateRubric,
  updateRubricStatus,
} from '@/services/assessment-config';
import type { Rubric, RubricCriterion } from '@/services/assessment-config/types';

type RubricRecord = { mode: 'create'; rubric?: never } | { mode: 'view' | 'edit'; rubric: Rubric };

/** View/Thêm mới/Chỉnh sửa all render the exact same field list, order and grouping — only
 * `readOnly` changes whether a field is an input or a display box (mirrors AssetRecordDialog, the
 * Tài liệu nguồn reference pattern). */
function RubricRecordDialog({ record, onClose, onSaved }: {
  record: RubricRecord;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { mode, rubric } = record;
  const readOnly = mode === 'view';
  const [title, setTitle] = useState(rubric?.title ?? '');
  const [concept, setConcept] = useState(rubric?.concept ?? '');
  const [totalPoints, setTotalPoints] = useState(rubric?.totalPoints ?? 100);
  const [criteria, setCriteria] = useState<RubricCriterion[]>(
    rubric?.criteria.length ? rubric.criteria : [{ name: '', weightPct: 100 }],
  );
  const [conceptName, setConceptName] = useState<string | null>(null);

  useEffect(() => {
    if (!rubric?.concept) {
      setConceptName(null);
      return;
    }
    let cancelled = false;
    getConcept(rubric.concept)
      .then((c) => {
        if (!cancelled) setConceptName(c.name);
      })
      .catch(() => {
        if (!cancelled) setConceptName(null);
      });
    return () => {
      cancelled = true;
    };
  }, [rubric]);

  const cleanCriteria = criteria.filter((c) => c.name);
  const weightSum = cleanCriteria.reduce((s, c) => s + (Number(c.weightPct) || 0), 0);
  const weightOk = cleanCriteria.length > 0 && Math.abs(weightSum - 100) <= 0.01;

  const submit = async () => {
    if (!weightOk) {
      toast('Tổng trọng số các tiêu chí phải bằng 100%');
      return;
    }
    try {
      if (mode === 'edit') await updateRubric(rubric._id, { title, totalPoints, criteria: cleanCriteria });
      else await createRubric({ title, concept, totalPoints, criteria: cleanCriteria });
      toast(mode === 'edit' ? 'Cập nhật rubric thành công' : 'Thêm rubric thành công');
      onSaved();
      onClose();
    } catch (err) {
      toast(describeApiError(err, 'Lưu rubric thất bại.'));
    }
  };

  return (
    <RecordFormDialog
      entityName="rubric"
      mode={mode}
      expandable
      onClose={onClose}
      onSubmit={submit}
      disabled={!title.trim() || !concept.trim() || !weightOk}
    >
      <div className="flex flex-col gap-4">
        <FormField label="Tên rubric" required={!readOnly}>
          {readOnly ? <DetailFieldValue>{title}</DetailFieldValue> : (
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nhập tên rubric"
            />
          )}
        </FormField>
        <FormField label="Kiến thức" required={!readOnly}>
          {readOnly ? <DetailFieldValue>{conceptName ?? concept}</DetailFieldValue> : (
            // Backend keeps concept immutable after creation (updateRubricSchema has no concept
            // field) — still shown, just read-only, so Edit never drops a field View/Create show.
            <ConceptSelect
              value={concept}
              onChange={setConcept}
              placeholder="Chọn kiến thức"
              disabled={mode === 'edit'}
            />
          )}
        </FormField>
        <FormField label="Tổng điểm (thang điểm chấm)">
          {readOnly ? <DetailFieldValue>{totalPoints}</DetailFieldValue> : (
            <Input
              type="number"
              min={1}
              max={1000}
              value={totalPoints}
              onChange={(e) => setTotalPoints(Number(e.target.value))}
              placeholder="Nhập tổng điểm"
              className="w-28"
            />
          )}
        </FormField>
        <FormField label="Trạng thái">
          <DetailFieldValue>
            {rubric ? (
              <StatusBadge variant={rubric.status === 'active' ? 'success' : 'neutral'}>
                {rubric.status === 'active' ? 'Hoạt động' : 'Đã ngừng'}
              </StatusBadge>
            ) : (
              ''
            )}
          </DetailFieldValue>
        </FormField>
        <FormField label={`Tiêu chí chấm (${cleanCriteria.length})`} required={!readOnly}>
          {readOnly ? (
            <DetailFieldValue emptyLabel="Chưa có tiêu chí">
              {rubric.criteria.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  {rubric.criteria.map((c, i) => (
                    <span key={i}>
                      • {c.name} —{' '}
                      <span className="font-medium">
                        {c.weightPct}% ({((c.weightPct / 100) * rubric.totalPoints).toFixed(1)} điểm)
                      </span>
                      {c.description ? ` (${c.description})` : ''}
                    </span>
                  ))}
                </div>
              ) : null}
            </DetailFieldValue>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-muted-foreground">% trọng số, tổng phải bằng 100%</p>
              {criteria.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={c.name}
                    onChange={(e) =>
                      setCriteria(criteria.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)))
                    }
                    placeholder="Nhập tên tiêu chí"
                    className="flex-1"
                  />
                  <Input
                    type="number"
                    min={0.01}
                    max={100}
                    step={0.01}
                    value={c.weightPct}
                    onChange={(e) =>
                      setCriteria(
                        criteria.map((x, idx) => (idx === i ? { ...x, weightPct: Number(e.target.value) } : x)),
                      )
                    }
                    placeholder="Nhập % trọng số"
                    className="w-28"
                  />
                  <span className="w-20 shrink-0 text-xs text-muted-foreground">
                    {totalPoints && c.weightPct ? ((c.weightPct / 100) * totalPoints).toFixed(1) : 0} điểm
                  </span>
                  <button type="button" onClick={() => setCriteria(criteria.filter((_, idx) => idx !== i))}>
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-danger" />
                  </button>
                </div>
              ))}
              <AddButton
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => setCriteria([...criteria, { name: '', weightPct: 0 }])}
              >
                Thêm tiêu chí
              </AddButton>
              <p className={`text-sm ${weightOk ? 'text-muted-foreground' : 'font-medium text-danger'}`}>
                Tổng trọng số: {weightSum}% {weightOk ? '' : '(phải bằng 100%)'}
              </p>
            </div>
          )}
        </FormField>
      </div>
    </RecordFormDialog>
  );
}

export default function RubricAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [tableKey, setTableKey] = useState(0);
  const [record, setRecord] = useState<RubricRecord | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const reload = () => setTableKey((k) => k + 1);

  const columns: ColumnDef<Rubric>[] = [
    { accessorKey: 'title', header: 'Tên rubric', meta: { enableColumnSearch: true } },
    { id: 'criteriaCount', header: 'Số tiêu chí', cell: ({ row }) => row.original.criteria.length },
    { id: 'totalPoints', header: 'Tổng điểm', cell: ({ row }) => row.original.totalPoints },
    {
      accessorKey: 'status',
      header: 'Trạng thái',
      cell: ({ getValue }) =>
        getValue<string>() === 'active' ? (
          <StatusBadge variant="success">Hoạt động</StatusBadge>
        ) : (
          <StatusBadge variant="neutral">Đã ngừng</StatusBadge>
        ),
    },
    {
      accessorKey: 'source',
      header: 'Nguồn',
      cell: ({ getValue }) => <SourceBadge source={getValue<Rubric['source']>()} />,
    },
  ];

  return (
    <AppShell
      menu={adminMenu}
      title="Rubric chấm tự luận"
      breadcrumb={['Trang chủ', 'Cấu hình bài kiểm tra', 'Rubric']}
      userName={user?.fullName ?? ''}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-foreground">Rubric chấm tự luận</h1>
        <AddButton onClick={() => setRecord({ mode: 'create' })}>
          Thêm mới
        </AddButton>
      </div>
      <DataTablePage<Rubric>
        key={tableKey}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm rubric…"
        emptyLabel="Chưa có rubric nào"
        fetcher={async ({ page, pageSize, search }) => {
          const res = await listRubrics({ page, limit: pageSize });
          const filtered = search
            ? res.data.filter((r) => r.title.toLowerCase().includes(search.toLowerCase()))
            : res.data;
          return { data: filtered, total: res.meta?.total ?? filtered.length };
        }}
        toolbarActions={[
          {
            key: 'create',
            label: 'Tạo rubric mới',
            onSelect: () => setRecord({ mode: 'create' }),
          },
          {
            key: 'export',
            label: 'Xuất rubric',
            onSelect: async () => {
              const items = await exportRubrics();
              const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'rubric-cham-tu-luan.json';
              a.click();
              URL.revokeObjectURL(url);
            },
          },
          {
            key: 'import',
            label: 'Nhập rubric (dán JSON)',
            onSelect: () => setImportOpen(true),
          },
        ]}
        rowActions={[
          { key: 'view', label: 'Xem chi tiết', icon: <Eye />, onSelect: (row) => setRecord({ mode: 'view', rubric: row }) },
          {
            key: 'edit',
            label: 'Chỉnh sửa',
            icon: <Pencil />,
            onSelect: (row) => setRecord({ mode: 'edit', rubric: row }),
          },
          {
            key: 'archive',
            label: 'Ngừng sử dụng',
            icon: <Ban />,
            danger: true,
            hidden: (row) => row.status === 'archived',
            onSelect: async (row) => {
              await updateRubricStatus(row._id, 'archived');
              toast('Đã ngừng sử dụng rubric');
              reload();
            },
          },
          {
            key: 'restore',
            label: 'Khôi phục',
            icon: <RotateCcw />,
            hidden: (row) => row.status === 'active',
            onSelect: async (row) => {
              await updateRubricStatus(row._id, 'active');
              toast('Đã khôi phục rubric');
              reload();
            },
          },
        ]}
      />

      {record && (
        <RubricRecordDialog
          key={`${record.mode}:${record.rubric?._id ?? ''}`}
          record={record}
          onClose={() => setRecord(null)}
          onSaved={reload}
        />
      )}
      <PromptDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Nhập rubric (JSON)"
        description="Dán danh sách rubric dạng JSON (mảng object title, concept, criteria...)."
        label="Dữ liệu JSON"
        placeholder='[{"title": "...", "criteria": []}]'
        multiline
        rows={6}
        required
        confirmLabel="Nhập rubric"
        onConfirm={async (raw) => {
          try {
            const items = JSON.parse(raw);
            const res = await importRubrics(items);
            toast.success(`Đã nhập ${res.createdCount} rubric, ${res.errorCount} lỗi`);
            reload();
          } catch (err) {
            throw new Error(describeApiError(err, 'JSON không hợp lệ hoặc nhập rubric thất bại'));
          }
        }}
      />
    </AppShell>
  );
}
