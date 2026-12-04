import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { describeApiError } from '@/services/apiError';
import { Ban, Copy, Eye, Pencil, Repeat, RotateCcw, Settings2, Trash2 } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { AddButton } from '@/components/ui/add-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog';
import { DetailFieldValue, FormDialogFooter, FormDialogTitle, FormField } from '@/components/DialogForm';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DataTablePage } from '@/components/DataTablePage';
import { PromptDialog } from '@/components/PromptDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { SourceBadge } from '@/components/SourceBadge';
import { ConceptSelect } from '@/components/ConceptSelect';
import {
  archiveAssessmentConfig,
  createAssessmentConfig,
  duplicateAssessmentConfig,
  exportAssessmentConfigs,
  importAssessmentConfigs,
  listAssessmentConfigs,
  removeAssessmentConfig,
  restoreAssessmentConfig,
  updateAssessmentConfig,
  updateAssessmentConfigPolicy,
} from '@/services/assessment-config';
import type {
  AssessmentConfig,
  AssessmentConfigKind,
  ShowAnswersPolicy,
} from '@/services/assessment-config/types';
import { getConcept } from '@/services/knowledge';
import { getQuestion } from '@/services/question-bank';
import type { Question, QuestionDifficulty } from '@/services/question-bank/types';

const DIFFICULTY_LABEL: Record<QuestionDifficulty, string> = { easy: 'Dễ', medium: 'TB', hard: 'Khó' };

/** Real, read-only difficulty mix among the questions the admin actually picked for this config —
 * not a selection-by-percentage mechanic, which nothing on this screen's backend model supports
 * (AssessmentConfigItem just stores a `questions[]` id list; `difficulty_mix` as a generation input
 * belongs to the AI question-bank generator, a different flow — see question-bank.model.js). */
function QuestionPreviewPanel({ questions }: { questions: Question[] }) {
  if (!questions.length) return null;
  const counts: Record<QuestionDifficulty, number> = { easy: 0, medium: 0, hard: 0 };
  questions.forEach((q) => { counts[q.difficulty] += 1; });
  const total = questions.length;
  return (
    <p className="text-xs text-muted-foreground">
      Phân bổ độ khó trong {total} câu đã chọn:{' '}
      {(['easy', 'medium', 'hard'] as const)
        .map((d) => `${DIFFICULTY_LABEL[d]} ${Math.round((counts[d] / total) * 100)}%`)
        .join(' · ')}
    </p>
  );
}

function PreviewQuestionsDialog({
  open,
  onClose,
  questions,
}: {
  open: boolean;
  onClose: () => void;
  questions: Question[];
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent size="md" className="tw-scope">
        <DialogHeader>
          <FormDialogTitle icon={Eye}>Xem thử đề bài ({questions.length} câu)</FormDialogTitle>
        </DialogHeader>
        <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto py-2">
          {questions.length === 0 && (
            <p className="text-sm text-muted-foreground">Chưa có câu hỏi hợp lệ nào trong danh sách.</p>
          )}
          {questions.map((q, idx) => (
            <div key={q._id} className="rounded-control border border-border p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-foreground">
                  Câu {idx + 1}. {q.text}
                </p>
                <StatusBadge variant="neutral">{DIFFICULTY_LABEL[q.difficulty]}</StatusBadge>
              </div>
              {q.type !== 'essay' && (
                <ul className="flex flex-col gap-0.5 text-xs text-muted-foreground">
                  {q.options.map((opt, oi) => (
                    <li key={oi}>
                      • {opt.text} {opt.isCorrect && <span className="text-success">(đúng)</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const KIND_LABEL: Record<AssessmentConfigKind, string> = {
  placement: 'Bài kiểm tra đầu vào',
  practice: 'Luyện tập theo kiến thức',
  chapter_test: 'Kiểm tra theo chương',
  mock_exam: 'Thi thử',
  independent_check: 'Kiểm tra độc lập',
};

type AssessmentConfigRecord =
  | { mode: 'create'; config?: never }
  | { mode: 'view' | 'edit'; config: AssessmentConfig };

/** View/Thêm mới/Chỉnh sửa all render the exact same field list, order and grouping — only
 * `readOnly` changes whether a field is an input or a display box (mirrors AssetRecordDialog, the
 * Tài liệu nguồn reference pattern). Chính sách làm lại/hiển thị đáp án stay read-only here and are
 * edited via the dedicated "Chính sách làm lại/đáp án" row action, same as status via archive/restore. */
function ConfigRecordDialog({ record, onClose, onSaved }: {
  record: AssessmentConfigRecord;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { mode, config } = record;
  const readOnly = mode === 'view';
  const [title, setTitle] = useState(config?.title ?? '');
  const [concept, setConcept] = useState(config?.concept ?? '');
  const [questionsCsv, setQuestionsCsv] = useState(config?.questions.join(', ') ?? '');
  const [kind, setKind] = useState<AssessmentConfigKind>(config?.kind ?? 'chapter_test');
  const [passScore, setPassScore] = useState(config?.passScore ?? 50);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(config?.timeLimitMinutes ?? 0);
  const [selectedQuestions, setSelectedQuestions] = useState<Question[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [conceptName, setConceptName] = useState<string | null>(null);

  useEffect(() => {
    if (!config) {
      setConceptName(null);
      return;
    }
    let cancelled = false;
    getConcept(config.concept)
      .then((c) => {
        if (!cancelled) setConceptName(c.name);
      })
      .catch(() => {
        if (!cancelled) setConceptName(null);
      });
    return () => {
      cancelled = true;
    };
  }, [config]);

  // Resolve the typed/pasted question ids to their real records so the difficulty-mix summary,
  // "Xem thử" preview and the Xem chi tiết question list all reflect what's actually in the bank.
  useEffect(() => {
    const ids = questionsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!ids.length) {
      setSelectedQuestions([]);
      return;
    }
    let cancelled = false;
    Promise.all(ids.map((id) => getQuestion(id).catch(() => null))).then((qs) => {
      if (!cancelled) setSelectedQuestions(qs.filter((q): q is Question => !!q));
    });
    return () => {
      cancelled = true;
    };
  }, [questionsCsv]);

  const submit = async () => {
    const questions = questionsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      if (mode === 'edit') {
        await updateAssessmentConfig(config._id, { title, questions, passScore, timeLimitMinutes, kind });
      } else {
        await createAssessmentConfig({ title, concept, questions, passScore, timeLimitMinutes, kind });
      }
      toast(mode === 'edit' ? 'Cập nhật cấu hình thành công' : 'Thêm cấu hình thành công');
      onSaved();
      onClose();
    } catch (err) {
      toast(describeApiError(err, 'Lưu đề bài thất bại — kiểm tra lại mã kiến thức/câu hỏi.'));
    }
  };

  const questionIds = questionsCsv
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const questionMap = new Map(selectedQuestions.map((q) => [q._id, q]));

  return (
    <>
      <RecordFormDialog
        entityName="cấu hình bài kiểm tra"
        mode={mode}
        expandable
        onClose={onClose}
        onSubmit={submit}
        disabled={!title.trim() || !concept.trim() || questionIds.length === 0}
      >
        <div className="flex flex-col gap-4">
          <FormField label="Tên đề bài" required={!readOnly}>
            {readOnly ? <DetailFieldValue>{title}</DetailFieldValue> : (
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nhập tên đề bài"
              />
            )}
          </FormField>
          <FormField label="Kiến thức" required={!readOnly}>
            {readOnly ? <DetailFieldValue>{conceptName ?? concept}</DetailFieldValue> : (
              // Backend keeps concept immutable after creation (assessment-config.validation's
              // updateSchema has no concept field) — still shown, just read-only, so Edit never
              // drops a field View/Create both show.
              <ConceptSelect value={concept} onChange={setConcept} disabled={mode === 'edit'} placeholder="Chọn kiến thức" />
            )}
          </FormField>
          <FormField label="Loại">
            {readOnly ? <DetailFieldValue>{KIND_LABEL[kind]}</DetailFieldValue> : (
              <Select value={kind} onValueChange={(v) => setKind(v as AssessmentConfigKind)}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn loại" />
                </SelectTrigger>
                <SelectContent className="tw-scope">
                  {Object.entries(KIND_LABEL).map(([v, label]) => (
                    <SelectItem key={v} value={v}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>
          <FormField label="Điểm đạt">
            {readOnly ? <DetailFieldValue>{`${passScore}%`}</DetailFieldValue> : (
              <Input
                type="number"
                min={0}
                max={100}
                value={passScore}
                onChange={(e) => setPassScore(Number(e.target.value))}
                placeholder="Nhập điểm đạt"
                className="w-32"
              />
            )}
          </FormField>
          <FormField label="Thời gian">
            {readOnly ? (
              <DetailFieldValue>
                {timeLimitMinutes ? `${timeLimitMinutes} phút` : 'Không giới hạn'}
              </DetailFieldValue>
            ) : (
              <Input
                type="number"
                min={0}
                value={timeLimitMinutes}
                onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
                placeholder="Nhập thời gian"
                className="w-28"
              />
            )}
          </FormField>
          <FormField label="Trạng thái">
            <DetailFieldValue>
              {config ? (
                <StatusBadge variant={config.status === 'active' ? 'success' : 'neutral'}>
                  {config.status === 'active' ? 'Hoạt động' : 'Đã ngừng'}
                </StatusBadge>
              ) : (
                ''
              )}
            </DetailFieldValue>
          </FormField>
          <FormField label={`Câu hỏi (${questionIds.length})`} required={!readOnly}>
            {readOnly ? (
              <DetailFieldValue emptyLabel="Chưa có câu hỏi">
                {questionIds.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    {questionIds.map((id, idx) => {
                      const q = questionMap.get(id);
                      return (
                        <span key={id}>
                          {idx + 1}. {q ? q.text : id}
                        </span>
                      );
                    })}
                  </div>
                ) : null}
              </DetailFieldValue>
            ) : (
              <>
                <textarea
                  value={questionsCsv}
                  onChange={(e) => setQuestionsCsv(e.target.value)}
                  placeholder="Nhập mã câu hỏi"
                  rows={2}
                  className="w-full rounded-control border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <QuestionPreviewPanel questions={selectedQuestions} />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!selectedQuestions.length}
                    onClick={() => setPreviewOpen(true)}
                  >
                    Xem thử
                  </Button>
                </div>
              </>
            )}
          </FormField>
          <FormField label="Chính sách làm lại">
            <DetailFieldValue>
              {config
                ? `Số lần tối đa: ${config.retryPolicy?.maxAttempts || 'Không giới hạn'} • Thời gian chờ: ${config.retryPolicy?.cooldownMinutes ?? 0} phút`
                : ''}
            </DetailFieldValue>
          </FormField>
          <FormField label="Hiển thị đáp án">
            <DetailFieldValue>
              {config
                ? config.showAnswersPolicy === 'after_due'
                  ? 'Sau hạn'
                  : config.showAnswersPolicy === 'never'
                    ? 'Không hiện đáp án'
                    : 'Ngay sau khi nộp'
                : ''}
            </DetailFieldValue>
          </FormField>
        </div>
      </RecordFormDialog>
      <PreviewQuestionsDialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        questions={selectedQuestions}
      />
    </>
  );
}

function PolicyDialog({
  open,
  onClose,
  target,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  target: AssessmentConfig | null;
  onSaved: () => void;
}) {
  const [maxAttempts, setMaxAttempts] = useState(0);
  const [cooldownMinutes, setCooldownMinutes] = useState(0);
  const [showAnswersPolicy, setShowAnswersPolicy] = useState<ShowAnswersPolicy>('after_submit');

  const load = (c: AssessmentConfig | null) => {
    setMaxAttempts(c?.retryPolicy?.maxAttempts ?? 0);
    setCooldownMinutes(c?.retryPolicy?.cooldownMinutes ?? 0);
    setShowAnswersPolicy(c?.showAnswersPolicy ?? 'after_submit');
  };

  const submit = async () => {
    if (!target) return;
    await updateAssessmentConfigPolicy(target._id, {
      retryPolicy: { maxAttempts, cooldownMinutes },
      showAnswersPolicy,
    });
    toast('Cập nhật chính sách thành công');
    onSaved();
    onClose();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (v) load(target);
        if (!v) onClose();
      }}
    >
      <DialogContent size="sm" className="tw-scope">
        <DialogHeader>
          <FormDialogTitle icon={Settings2}>Chính sách làm lại &amp; hiển thị đáp án</FormDialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <FormField label="Số lần làm lại tối đa">
            <Input
              type="number"
              min={0}
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(Number(e.target.value))}
              placeholder="Nhập số lần làm lại tối đa"
            />
          </FormField>
          <FormField label="Thời gian chờ giữa các lần (phút)">
            <Input
              type="number"
              min={0}
              value={cooldownMinutes}
              onChange={(e) => setCooldownMinutes(Number(e.target.value))}
              placeholder="Nhập thời gian chờ"
            />
          </FormField>
          <FormField label="Hiển thị đáp án">
            <Select
              value={showAnswersPolicy}
              onValueChange={(v) => setShowAnswersPolicy(v as ShowAnswersPolicy)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn chính sách hiển thị đáp án" />
              </SelectTrigger>
              <SelectContent className="tw-scope">
                <SelectItem value="after_submit">Hiện đáp án ngay sau khi nộp</SelectItem>
                <SelectItem value="after_due">Hiện đáp án sau hạn</SelectItem>
                <SelectItem value="never">Không hiện đáp án</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
        </div>
        <FormDialogFooter onCancel={onClose} submitLabel="Lưu lại" onSubmit={submit} />
      </DialogContent>
    </Dialog>
  );
}

export default function AssessmentConfigAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [tableKey, setTableKey] = useState(0);
  const [record, setRecord] = useState<AssessmentConfigRecord | null>(null);
  const [policyTarget, setPolicyTarget] = useState<AssessmentConfig | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [deleting, setDeleting] = useState<AssessmentConfig | null>(null);

  const reload = () => setTableKey((k) => k + 1);

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await removeAssessmentConfig(deleting._id);
      toast.success('Xóa cấu hình thành công');
      reload();
    } catch (err) {
      toast.error(describeApiError(err, 'Xóa cấu hình thất bại'));
    } finally {
      setDeleting(null);
    }
  };

  const columns: ColumnDef<AssessmentConfig>[] = [
    { accessorKey: 'title', header: 'Tên đề bài', meta: { enableColumnSearch: true } },
    {
      accessorKey: 'kind',
      header: 'Loại',
      cell: ({ getValue }) => KIND_LABEL[getValue<AssessmentConfigKind>()],
    },
    { id: 'questionCount', header: 'Số câu hỏi', cell: ({ row }) => row.original.questions.length },
    { accessorKey: 'passScore', header: 'Điểm đạt', cell: ({ getValue }) => `${getValue<number>()}%` },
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
      cell: ({ getValue }) => <SourceBadge source={getValue<AssessmentConfig['source']>()} />,
    },
  ];

  return (
    <AppShell
      menu={adminMenu}
      title="Cấu hình bài kiểm tra"
      breadcrumb={['Trang chủ', 'Cấu hình bài kiểm tra']}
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
        <h1 className="text-xl font-bold text-foreground">Cấu hình bài kiểm tra</h1>
        <AddButton onClick={() => setRecord({ mode: 'create' })}>
          Thêm mới
        </AddButton>
      </div>
      <DataTablePage<AssessmentConfig>
        key={tableKey}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm đề bài…"
        emptyLabel="Chưa có cấu hình bài kiểm tra nào"
        fetcher={async ({ page, pageSize, search }) => {
          const res = await listAssessmentConfigs({ page, limit: pageSize });
          const filtered = search
            ? res.data.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))
            : res.data;
          return { data: filtered, total: res.meta?.total ?? filtered.length };
        }}
        toolbarActions={[
          {
            key: 'create',
            label: 'Tạo cấu hình mới',
            onSelect: () => setRecord({ mode: 'create' }),
          },
          {
            key: 'export',
            label: 'Xuất cấu hình',
            onSelect: async () => {
              const items = await exportAssessmentConfigs();
              const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'cau-hinh-bai-kiem-tra.json';
              a.click();
              URL.revokeObjectURL(url);
            },
          },
          {
            key: 'import',
            label: 'Nhập cấu hình (dán JSON)',
            onSelect: () => setImportOpen(true),
          },
        ]}
        rowActions={[
          { key: 'view', label: 'Xem chi tiết', icon: <Eye />, onSelect: (row) => setRecord({ mode: 'view', config: row }) },
          {
            key: 'edit',
            label: 'Chỉnh sửa',
            icon: <Pencil />,
            onSelect: (row) => setRecord({ mode: 'edit', config: row }),
          },
          {
            key: 'policy',
            label: 'Chính sách làm lại/đáp án',
            icon: <Repeat />,
            onSelect: (row) => setPolicyTarget(row),
          },
          {
            key: 'duplicate',
            label: 'Sao chép cấu hình',
            icon: <Copy />,
            onSelect: async (row) => {
              await duplicateAssessmentConfig(row._id);
              toast('Đã sao chép cấu hình');
              reload();
            },
          },
          {
            key: 'archive',
            label: 'Ngừng sử dụng',
            icon: <Ban />,
            danger: true,
            hidden: (row) => row.status === 'archived',
            onSelect: async (row) => {
              await archiveAssessmentConfig(row._id);
              toast('Đã ngừng sử dụng cấu hình');
              reload();
            },
          },
          {
            key: 'restore',
            label: 'Khôi phục',
            icon: <RotateCcw />,
            hidden: (row) => row.status === 'active',
            onSelect: async (row) => {
              await restoreAssessmentConfig(row._id);
              toast('Đã khôi phục cấu hình');
              reload();
            },
          },
          {
            key: 'delete',
            label: 'Xoá',
            icon: <Trash2 />,
            danger: true,
            onSelect: (row) => setDeleting(row),
          },
        ]}
      />

      {record && (
        <ConfigRecordDialog
          key={`${record.mode}:${record.config?._id ?? ''}`}
          record={record}
          onClose={() => setRecord(null)}
          onSaved={reload}
        />
      )}
      <PolicyDialog
        open={!!policyTarget}
        onClose={() => setPolicyTarget(null)}
        target={policyTarget}
        onSaved={reload}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title="Xóa cấu hình?"
        description={`${deleting?.title ?? 'Cấu hình này'} sẽ bị xóa khỏi hệ thống.`}
        onConfirm={handleDelete}
      />
      <PromptDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Nhập cấu hình bài kiểm tra (JSON)"
        description="Dán danh sách cấu hình dạng JSON (mảng object title, concept, questions...)."
        label="Dữ liệu JSON"
        placeholder='[{"title": "...", "concept": "..."}]'
        multiline
        rows={6}
        required
        confirmLabel="Nhập cấu hình"
        onConfirm={async (raw) => {
          try {
            const items = JSON.parse(raw);
            const res = await importAssessmentConfigs(items);
            toast.success(`Đã nhập ${res.createdCount} cấu hình, ${res.errorCount} lỗi`);
            reload();
          } catch (err) {
            throw new Error(describeApiError(err, 'JSON không hợp lệ hoặc nhập cấu hình thất bại'));
          }
        }}
      />
    </AppShell>
  );
}
