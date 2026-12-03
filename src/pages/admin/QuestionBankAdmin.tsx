import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import type { ApiError } from '@/services/apiError';
import {
  Archive,
  Ban,
  BookMarked,
  CheckCircle2,
  Copy,
  Eye,
  ListChecks,
  PenLine,
  Pencil,
  RefreshCcw,
  RotateCcw,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { Button } from '@/components/ui/button';
import { AddButton } from '@/components/ui/add-button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogBody, DialogContent, DialogHeader } from '@/components/ui/dialog';
import { DetailRow, FormDialogFooter, FormDialogTitle, FormField } from '@/components/DialogForm';
import { EmptyValue } from '@/components/DetailView';
import { ClampLine, DataTablePage } from '@/components/DataTablePage';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PromptDialog } from '@/components/PromptDialog';
import { getEnumLabel } from '@/constants/enumLabels';
import { StatusBadge } from '@/components/StatusBadge';
import { SourceBadge } from '@/components/SourceBadge';
import { StatCard } from '@/components/StatCard';
import {
  approveFromAiDraft,
  archiveQuestion,
  createQuestion,
  duplicateQuestion,
  exportQuestions,
  findDuplicateQuestions,
  getQualityStats,
  importQuestions,
  listQuestions,
  previewRegradeImpact,
  removeQuestion,
  restoreQuestion,
  confirmRegrade,
  updateQuestion,
} from '@/services/question-bank';
import { generateQuestionDraft, listQuestionDrafts, rejectQuestionDraft } from '@/services/ai-assist';
import type { DraftQuestion, QuestionDraftReviewItem } from '@/services/ai-assist/types';
import type {
  Question,
  QuestionDifficulty,
  QuestionOption,
  QuestionQualityStat,
  QuestionType,
} from '@/services/question-bank/types';

interface QuestionFormState {
  concept: string;
  type: QuestionType;
  text: string;
  options: QuestionOption[];
  referenceAnswer: string;
  difficulty: QuestionDifficulty;
  points: number;
}

const TYPE_LABEL: Record<QuestionType, string> = {
  mcq: 'Trắc nghiệm',
  true_false: 'Đúng/sai',
  essay: 'Tự luận',
};

const EMPTY_FORM: QuestionFormState = {
  concept: '',
  type: 'mcq',
  text: '',
  options: [{ text: '', isCorrect: true }, { text: '' }],
  referenceAnswer: '',
  difficulty: 'medium',
  points: 10,
};

export function QuestionFormDialog({
  open,
  onClose,
  editing,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  editing: Question | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<QuestionFormState>(EMPTY_FORM);

  const load = (q: Question | null) => {
    setForm(
      q
        ? {
            concept: typeof q.concept === 'string' ? q.concept : q.concept._id,
            type: q.type,
            text: q.text,
            options: q.options.length ? q.options : EMPTY_FORM.options,
            referenceAnswer: q.referenceAnswer ?? '',
            difficulty: q.difficulty,
            points: q.points,
          }
        : EMPTY_FORM,
    );
  };

  const submit = async () => {
    try {
      const payload = {
        concept: form.concept,
        type: form.type,
        text: form.text,
        options:
          form.type === 'mcq' || form.type === 'true_false' ? form.options.filter((o) => o.text) : undefined,
        referenceAnswer: form.type === 'essay' ? form.referenceAnswer : undefined,
        difficulty: form.difficulty,
        points: form.points,
      };
      if (editing) await updateQuestion(editing._id, payload);
      else await createQuestion(payload);
      toast(editing ? 'Đã cập nhật câu hỏi' : 'Đã tạo câu hỏi');
      onSaved();
      onClose();
    } catch (err) {
      toast((err as ApiError)?.message || 'Lưu câu hỏi thất bại, kiểm tra lại dữ liệu.');
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (v) load(editing);
        if (!v) onClose();
      }}
    >
      <DialogContent expandable size="lg" className="tw-scope flex max-h-[85vh] flex-col">
        <DialogHeader>
          <FormDialogTitle icon={editing ? Pencil : Plus}>
            {editing ? 'Chỉnh sửa Câu hỏi' : 'Thêm mới Câu hỏi'}
          </FormDialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className="flex flex-col gap-4">
            <FormField label="Kiến thức" required>
              <Input
                value={form.concept}
                onChange={(e) => setForm({ ...form, concept: e.target.value })}
                placeholder="Mã kiến thức (concept id)"
              />
            </FormField>
            <FormField label="Nội dung câu hỏi" required>
              <textarea
                value={form.text}
                onChange={(e) => setForm({ ...form, text: e.target.value })}
                placeholder="Nhập nội dung câu hỏi"
                rows={2}
                className="w-full rounded-control border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </FormField>
            <div className="flex gap-2">
              <Select
                value={form.type}
                onValueChange={(v) => {
                  const type = v as QuestionType;
                  setForm({
                    ...form,
                    type,
                    options:
                      type === 'true_false'
                        ? [{ text: 'Đúng', isCorrect: true }, { text: 'Sai' }]
                        : form.options,
                  });
                }}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="tw-scope">
                  <SelectItem value="mcq">Trắc nghiệm</SelectItem>
                  <SelectItem value="true_false">Đúng/sai</SelectItem>
                  <SelectItem value="essay">Tự luận</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={form.difficulty}
                onValueChange={(v) => setForm({ ...form, difficulty: v as QuestionDifficulty })}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="tw-scope">
                  <SelectItem value="easy">Dễ</SelectItem>
                  <SelectItem value="medium">Trung bình</SelectItem>
                  <SelectItem value="hard">Khó</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="number"
                min={1}
                max={100}
                value={form.points}
                onChange={(e) => setForm({ ...form, points: Number(e.target.value) })}
                placeholder="Điểm"
                className="w-24"
              />
            </div>

            {form.type === 'mcq' || form.type === 'true_false' ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-foreground">
                  {form.type === 'true_false' ? 'Chọn đáp án đúng' : 'Phương án (chọn đúng 1 đáp án đúng)'}
                </p>
                {form.options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Checkbox
                      checked={!!opt.isCorrect}
                      onCheckedChange={() =>
                        setForm({
                          ...form,
                          options: form.options.map((o, idx) => ({ ...o, isCorrect: idx === i })),
                        })
                      }
                    />
                    {form.type === 'true_false' ? (
                      <span className="flex-1 text-sm text-foreground">{opt.text}</span>
                    ) : (
                      <Input
                        value={opt.text}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            options: form.options.map((o, idx) =>
                              idx === i ? { ...o, text: e.target.value } : o,
                            ),
                          })
                        }
                        placeholder={`Phương án ${i + 1}`}
                      />
                    )}
                    {form.type === 'mcq' && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, options: form.options.filter((_, idx) => idx !== i) })
                        }
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-danger" />
                      </button>
                    )}
                  </div>
                ))}
                {form.type === 'mcq' && (
                  <AddButton
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onClick={() => setForm({ ...form, options: [...form.options, { text: '' }] })}
                  >
                    Thêm phương án
                  </AddButton>
                )}
              </div>
            ) : (
              <textarea
                value={form.referenceAnswer}
                onChange={(e) => setForm({ ...form, referenceAnswer: e.target.value })}
                placeholder="Đáp án tham khảo (để AI chấm bài dựa vào)"
                rows={3}
                className="w-full rounded-control border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            )}
          </div>
        </DialogBody>
        <FormDialogFooter
          onCancel={onClose}
          submitLabel={editing ? 'Lưu lại' : 'Thêm mới'}
          onSubmit={submit}
        />
      </DialogContent>
    </Dialog>
  );
}

function ViewQuestionDialog({ question, onClose }: { question: Question | null; onClose: () => void }) {
  const conceptName =
    question && (typeof question.concept === 'string' ? question.concept : question.concept.name);
  return (
    <Dialog open={!!question} onOpenChange={(v) => !v && onClose()}>
      <DialogContent size="lg" className="tw-scope flex max-h-[85vh] flex-col">
        <DialogHeader>
          <FormDialogTitle icon={Eye}>Chi tiết Câu hỏi</FormDialogTitle>
        </DialogHeader>
        {question && (
          <DialogBody>
            <div className="flex flex-col">
              <DetailRow label="Nội dung">{question.text}</DetailRow>
              <DetailRow label="Kiến thức">{conceptName}</DetailRow>
              <DetailRow label="Loại">{TYPE_LABEL[question.type]}</DetailRow>
              <DetailRow label="Độ khó">{question.difficulty}</DetailRow>
              <DetailRow label="Điểm">{question.points}</DetailRow>
              <DetailRow label="Trạng thái">
                <StatusBadge variant={question.status === 'active' ? 'success' : 'neutral'}>
                  {question.status === 'active' ? 'Hoạt động' : 'Đã ngừng'}
                </StatusBadge>
              </DetailRow>
              {question.type === 'mcq' || question.type === 'true_false' ? (
                <DetailRow label="Phương án">
                  <div className="flex flex-col gap-1">
                    {question.options.map((o, i) => (
                      <span
                        key={i}
                        className={o.isCorrect ? 'font-semibold text-success' : 'text-muted-foreground'}
                      >
                        {o.isCorrect ? '✓ ' : '• '}
                        {o.text}
                      </span>
                    ))}
                  </div>
                </DetailRow>
              ) : (
                <DetailRow label="Đáp án tham khảo">{question.referenceAnswer}</DetailRow>
              )}
            </div>
          </DialogBody>
        )}
      </DialogContent>
    </Dialog>
  );
}

function GenerateQuestionAiDialog({
  open,
  onClose,
  onSaved,
  initialConcept,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  /** A2 "Sinh câu hỏi" from a source document's row: pre-fills the real concept that document is
   * tagged to — this is a real link (AssetItem.concept), but generation still only uses the
   * concept's name, never the document's own content, so this is not a document-grounded draft. */
  initialConcept?: string;
}) {
  const [concept, setConcept] = useState(initialConcept ?? '');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('medium');
  const [draft, setDraft] = useState<DraftQuestion | null>(null);
  const [generating, setGenerating] = useState(false);
  const [approving, setApproving] = useState(false);

  const reset = () => {
    setConcept(initialConcept ?? '');
    setDifficulty('medium');
    setDraft(null);
  };

  const generate = async () => {
    setGenerating(true);
    try {
      const result = await generateQuestionDraft({ concept, difficulty });
      setDraft(result);
      if (!result.valid) toast('AI trả về không đúng định dạng — kiểm tra lại nội dung trước khi duyệt.');
    } catch (err) {
      toast((err as ApiError)?.message || 'Sinh câu hỏi bằng AI thất bại.');
    } finally {
      setGenerating(false);
    }
  };

  const approve = async () => {
    if (!draft) return;
    setApproving(true);
    try {
      await approveFromAiDraft({
        aiAssistLogId: draft.aiAssistLogId,
        concept,
        text: draft.text,
        options: draft.options,
        difficulty,
      });
      toast('Đã duyệt câu hỏi AI sinh vào ngân hàng');
      onSaved();
      onClose();
      reset();
    } catch (err) {
      toast((err as ApiError)?.message || 'Duyệt thất bại — kiểm tra lại nội dung câu hỏi.');
    } finally {
      setApproving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          onClose();
          reset();
        }
      }}
    >
      <DialogContent expandable size="lg" className="tw-scope flex max-h-[85vh] flex-col">
        <DialogHeader>
          <FormDialogTitle icon={Sparkles}>Sinh Câu hỏi bằng AI</FormDialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              <Input
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                placeholder="Mã kiến thức (concept id)"
                className="flex-1"
              />
              <Select value={difficulty} onValueChange={(v) => setDifficulty(v as QuestionDifficulty)}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="tw-scope">
                  <SelectItem value="easy">Dễ</SelectItem>
                  <SelectItem value="medium">Trung bình</SelectItem>
                  <SelectItem value="hard">Khó</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="button" variant="outline" onClick={generate} disabled={!concept || generating}>
              {generating ? 'Đang sinh…' : draft ? 'Sinh lại' : 'Sinh câu hỏi'}
            </Button>

            {draft && (
              <div className="flex flex-col gap-2 rounded-control border border-border bg-muted/40 p-3">
                {!draft.valid && (
                  <p className="text-xs font-medium text-warning">
                    AI trả về không đúng định dạng — kiểm tra lại trước khi duyệt.
                  </p>
                )}
                <textarea
                  value={draft.text}
                  onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                  rows={2}
                  className="w-full rounded-control border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                {draft.options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Checkbox
                      checked={!!opt.isCorrect}
                      onCheckedChange={() =>
                        setDraft({
                          ...draft,
                          options: draft.options.map((o, idx) => ({ ...o, isCorrect: idx === i })),
                        })
                      }
                    />
                    <Input
                      value={opt.text}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          options: draft.options.map((o, idx) =>
                            idx === i ? { ...o, text: e.target.value } : o,
                          ),
                        })
                      }
                      placeholder={`Phương án ${i + 1}`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogBody>
        <FormDialogFooter
          onCancel={onClose}
          submitLabel="Duyệt vào ngân hàng chung"
          onSubmit={approve}
          disabled={!draft}
          submitting={approving}
        />
      </DialogContent>
    </Dialog>
  );
}

function DuplicatesPanel() {
  const [groups, setGroups] = useState<{ id: string; text: string }[][] | null>(null);

  const scan = async () => {
    const res = await findDuplicateQuestions();
    setGroups(res);
    if (res.length === 0) toast('Không phát hiện câu hỏi trùng lặp');
  };

  return (
    <div className="flex flex-col gap-3">
      <Button type="button" variant="outline" className="self-start" onClick={scan}>
        Quét câu hỏi trùng lặp
      </Button>
      {groups?.map((group, i) => (
        <div key={i} className="rounded-card border border-warning/30 bg-warning/5 p-4">
          <p className="mb-2 text-sm font-semibold text-foreground">Nhóm trùng lặp #{i + 1}</p>
          {group.map((q) => (
            <p key={q.id} className="text-sm text-muted-foreground">
              • {q.text}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}

function QualityStatsPanel() {
  const [stats, setStats] = useState<QuestionQualityStat[]>([]);

  useEffect(() => {
    getQualityStats().then(setStats);
  }, []);

  const columns: ColumnDef<QuestionQualityStat>[] = [
    {
      accessorKey: 'text',
      header: 'Câu hỏi',
      size: 360,
      cell: ({ getValue }) => <ClampLine text={getValue<string>()} />,
    },
    { accessorKey: 'attempts', header: 'Số lần làm', size: 110 },
    {
      accessorKey: 'correctRatePercent',
      header: 'Tỉ lệ đúng',
      cell: ({ getValue }) => {
        const v = getValue<number | null>();
        return v == null ? <EmptyValue label="Chưa có lượt làm" /> : `${v}%`;
      },
    },
    { accessorKey: 'openIssueCount', header: 'Báo lỗi đang mở' },
  ];
  return (
    <DataTablePage
      columns={columns}
      getRowId={(r) => r.question}
      emptyLabel="Chưa có dữ liệu thống kê"
      data={stats}
    />
  );
}

/** A5 "Review Workspace": just-generated drafts pending approval, each with its real flags —
 * `valid` (format check) and `possibleDuplicate` (live exact-text match against the active bank for
 * the same concept). No fabricated duplicate %, no stored NO_SOURCE/ANSWER_MISMATCH flags exist for
 * this pipeline today, so only these two real signals are shown. */
function ReviewWorkspacePanel({ refreshKey }: { refreshKey: number }) {
  const [drafts, setDrafts] = useState<QuestionDraftReviewItem[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    listQuestionDrafts().then(setDrafts);
  };

  useEffect(load, [refreshKey]);

  const approve = async (draft: QuestionDraftReviewItem) => {
    if (!draft.concept) {
      toast('Thiếu kiến thức gắn với câu hỏi này — không thể duyệt.');
      return;
    }
    setBusyId(draft.aiAssistLogId);
    try {
      await approveFromAiDraft({
        aiAssistLogId: draft.aiAssistLogId,
        concept: draft.concept._id,
        text: draft.text,
        options: draft.options,
      });
      toast('Đã duyệt câu hỏi vào ngân hàng chung');
      load();
    } catch (err) {
      toast((err as ApiError)?.message || 'Duyệt thất bại');
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (draft: QuestionDraftReviewItem) => {
    setBusyId(draft.aiAssistLogId);
    try {
      await rejectQuestionDraft(draft.aiAssistLogId);
      toast('Đã loại bỏ câu hỏi dự thảo');
      load();
    } catch (err) {
      toast((err as ApiError)?.message || 'Thao tác thất bại');
    } finally {
      setBusyId(null);
    }
  };

  if (drafts === null) return <p className="text-sm text-muted-foreground">Đang tải…</p>;
  if (drafts.length === 0) return <p className="text-sm text-muted-foreground">Không có câu hỏi dự thảo đang chờ duyệt</p>;

  return (
    <div className="flex flex-col gap-3">
      {drafts.map((draft) => (
        <div key={draft.aiAssistLogId} className="rounded-card border border-border bg-card p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {draft.valid ? (
              <StatusBadge variant="success">Định dạng hợp lệ</StatusBadge>
            ) : (
              <StatusBadge variant="danger">Sai định dạng</StatusBadge>
            )}
            {draft.possibleDuplicate && <StatusBadge variant="warning">Có thể trùng câu hỏi đã có</StatusBadge>}
            <span className="text-xs text-muted-foreground">
              {draft.concept?.name ?? '(không có kiến thức)'} · {draft.owner?.fullName ?? draft.owner?.email ?? ''}
            </span>
          </div>
          <p className="mb-2 text-sm text-foreground">{draft.text || '(AI không trả về nội dung hợp lệ)'}</p>
          <ul className="mb-3 flex flex-col gap-1">
            {draft.options.map((o, i) => (
              <li key={i} className={o.isCorrect ? 'text-sm font-medium text-success' : 'text-sm text-muted-foreground'}>
                {o.isCorrect ? '✓ ' : '• '}
                {o.text}
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              disabled={busyId === draft.aiAssistLogId || !draft.valid}
              onClick={() => approve(draft)}
            >
              <CheckCircle2 className="h-4 w-4" /> Duyệt
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busyId === draft.aiAssistLogId}
              onClick={() => reject(draft)}
            >
              <XCircle className="h-4 w-4" /> Loại bỏ
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function QuestionBankAdmin() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [tableKey, setTableKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Question | null>(null);
  // A2 "Sinh câu hỏi" from a source document's row navigates here with ?genConcept=<conceptId>.
  const initialGenConcept = searchParams.get('genConcept') ?? undefined;
  const [aiDraftOpen, setAiDraftOpen] = useState(!!initialGenConcept);
  const [viewing, setViewing] = useState<Question | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [regradeTarget, setRegradeTarget] = useState<{ question: Question; affectedCount: number } | null>(null);
  const [stats, setStats] = useState({ total: 0, mcq: 0, essay: 0, archived: 0 });

  useEffect(() => {
    if (initialGenConcept) {
      searchParams.delete('genConcept');
      setSearchParams(searchParams, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reload = () => setTableKey((k) => k + 1);

  // Lightweight real-data overview for the stat cards — the paginated table fetcher below only
  // ever sees one page, so breakdown counts need their own (small-scale) full fetch. Never fabricated.
  useEffect(() => {
    listQuestions({ limit: 1000 }).then((res) => {
      setStats({
        total: res.meta?.total ?? res.data.length,
        mcq: res.data.filter((q) => q.type !== 'essay').length,
        essay: res.data.filter((q) => q.type === 'essay').length,
        archived: res.data.filter((q) => q.status === 'archived').length,
      });
    });
  }, [tableKey]);

  const columns: ColumnDef<Question>[] = [
    { accessorKey: 'text', header: 'Nội dung', meta: { enableColumnSearch: true } },
    {
      accessorKey: 'type',
      header: 'Loại',
      meta: { filterOptions: ['mcq', 'true_false', 'essay'] },
      cell: ({ getValue }) => TYPE_LABEL[getValue<QuestionType>()],
    },
    {
      accessorKey: 'difficulty',
      header: 'Độ khó',
      meta: { filterOptions: ['easy', 'medium', 'hard'] },
      cell: ({ getValue }) => getEnumLabel(getValue<string>()),
    },
    { accessorKey: 'points', header: 'Điểm' },
    {
      accessorKey: 'status',
      header: 'Trạng thái',
      meta: { filterOptions: ['active', 'archived'] },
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
      cell: ({ getValue }) => <SourceBadge source={getValue<Question['source']>()} />,
    },
  ];

  return (
    <AppShell
      menu={adminMenu}
      title="Ngân hàng câu hỏi"
      breadcrumb={['Trang chủ', 'Ngân hàng câu hỏi']}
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
        <h1 className="text-xl font-bold text-foreground">Ngân hàng câu hỏi</h1>
        <AddButton
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          Thêm mới
        </AddButton>
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={BookMarked} label="Tổng số câu hỏi" value={stats.total} tone="blue" />
        <StatCard icon={ListChecks} label="Trắc nghiệm / Đúng-sai" value={stats.mcq} tone="mint" />
        <StatCard icon={PenLine} label="Tự luận" value={stats.essay} tone="amber" />
        <StatCard icon={Archive} label="Đã ngừng sử dụng" value={stats.archived} tone="blush" />
      </div>

      <Tabs defaultValue="list">
        <TabsList className="mb-4">
          <TabsTrigger value="list">Câu hỏi</TabsTrigger>
          <TabsTrigger value="review">Review Workspace (AI)</TabsTrigger>
          <TabsTrigger value="duplicates">Trùng lặp</TabsTrigger>
          <TabsTrigger value="quality">Thống kê chất lượng</TabsTrigger>
        </TabsList>

        <TabsContent value="list">
          <DataTablePage<Question>
            key={tableKey}
            columns={columns}
            getRowId={(r) => r._id}
            searchPlaceholder="Tìm câu hỏi…"
            emptyLabel="Chưa có câu hỏi nào"
            fetcher={async ({ page, pageSize, search, filters }) => {
              // Column filter popovers allow multi-select, but the API only takes one value per
              // field — best-effort: apply whichever is picked first.
              // shortcut: BE question list has no text-search param yet — fetch one page (cap
              // 100) and filter/paginate client-side so `total` matches the search results
              // instead of the server's pre-search count; upgrade to a server `q` param if the
              // bank grows past that.
              const res = await listQuestions({
                page: 1,
                limit: 100,
                type: filters.type?.[0] as QuestionType | undefined,
                difficulty: filters.difficulty?.[0] as QuestionDifficulty | undefined,
                status: filters.status?.[0] as Question['status'] | undefined,
              });
              const filtered = search
                ? res.data.filter((q) => q.text.toLowerCase().includes(search.toLowerCase()))
                : res.data;
              const start = (page - 1) * pageSize;
              return { data: filtered.slice(start, start + pageSize), total: filtered.length };
            }}
            toolbarActions={[
              {
                key: 'create',
                label: 'Thêm mới câu hỏi',
                onSelect: () => {
                  setEditing(null);
                  setFormOpen(true);
                },
              },
              { key: 'ai-draft', label: 'Sinh câu hỏi bằng AI', onSelect: () => setAiDraftOpen(true) },
              {
                key: 'export',
                label: 'Xuất ngân hàng câu hỏi',
                onSelect: async () => {
                  const items = await exportQuestions({});
                  const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'ngan-hang-cau-hoi.json';
                  a.click();
                  URL.revokeObjectURL(url);
                },
              },
              {
                key: 'import',
                label: 'Nhập câu hỏi (dán JSON)',
                onSelect: () => setImportOpen(true),
              },
            ]}
            rowActions={[
              { key: 'view', label: 'Xem chi tiết', icon: <Eye />, onSelect: (row) => setViewing(row) },
              {
                key: 'edit',
                label: 'Chỉnh sửa',
                icon: <Pencil />,
                onSelect: (row) => {
                  setEditing(row);
                  setFormOpen(true);
                },
              },
              {
                key: 'duplicate',
                label: 'Sao chép câu hỏi',
                icon: <Copy />,
                onSelect: async (row) => {
                  await duplicateQuestion(row._id);
                  toast('Đã sao chép câu hỏi');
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
                  await archiveQuestion(row._id);
                  toast('Đã ngừng sử dụng câu hỏi');
                  reload();
                },
              },
              {
                key: 'restore',
                label: 'Khôi phục',
                icon: <RotateCcw />,
                hidden: (row) => row.status === 'active',
                onSelect: async (row) => {
                  await restoreQuestion(row._id);
                  toast('Đã khôi phục câu hỏi');
                  reload();
                },
              },
              {
                key: 'regrade',
                label: 'Xem trước & chấm lại bài bị ảnh hưởng',
                icon: <RefreshCcw />,
                onSelect: async (row) => {
                  const preview = await previewRegradeImpact(row._id);
                  if (preview.affectedAttemptsCount === 0) {
                    toast('Không có bài làm nào bị ảnh hưởng');
                    return;
                  }
                  setRegradeTarget({ question: row, affectedCount: preview.affectedAttemptsCount });
                },
              },
              {
                key: 'delete',
                label: 'Xoá',
                icon: <Trash2 />,
                danger: true,
                onSelect: async (row) => {
                  await removeQuestion(row._id);
                  toast('Đã xoá câu hỏi');
                  reload();
                },
              },
            ]}
          />
        </TabsContent>

        <TabsContent value="review">
          <ReviewWorkspacePanel refreshKey={tableKey} />
        </TabsContent>

        <TabsContent value="duplicates">
          <DuplicatesPanel />
        </TabsContent>

        <TabsContent value="quality">
          <QualityStatsPanel />
        </TabsContent>
      </Tabs>

      <QuestionFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editing={editing}
        onSaved={reload}
      />
      <GenerateQuestionAiDialog
        open={aiDraftOpen}
        onClose={() => setAiDraftOpen(false)}
        onSaved={reload}
        initialConcept={initialGenConcept}
      />
      <ViewQuestionDialog question={viewing} onClose={() => setViewing(null)} />
      <PromptDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Nhập câu hỏi (JSON)"
        description="Dán danh sách câu hỏi dạng JSON (mảng object concept, type, text, options...)."
        label="Dữ liệu JSON"
        placeholder='[{"concept": "...", "type": "mcq", "text": "..."}]'
        multiline
        rows={6}
        required
        confirmLabel="Nhập câu hỏi"
        onConfirm={async (raw) => {
          try {
            const items = JSON.parse(raw);
            const res = await importQuestions(items);
            toast.success(`Đã nhập ${res.createdCount} câu hỏi, ${res.errorCount} lỗi`);
            reload();
          } catch (err) {
            throw new Error((err as ApiError)?.message || 'JSON không hợp lệ hoặc nhập câu hỏi thất bại');
          }
        }}
      />
      <ConfirmDialog
        open={Boolean(regradeTarget)}
        onOpenChange={(open) => { if (!open) setRegradeTarget(null); }}
        title="Xác nhận chấm lại bài làm"
        description={
          regradeTarget
            ? `Có ${regradeTarget.affectedCount} bài làm sẽ được chấm lại theo nội dung câu hỏi hiện tại. Bạn có chắc chắn muốn tiếp tục?`
            : ''
        }
        confirmLabel="Chấm lại"
        destructive={false}
        onConfirm={() => {
          if (!regradeTarget) return;
          void confirmRegrade(regradeTarget.question._id).then((result) => {
            toast.success(`Đã chấm lại ${result.regradedCount} bài làm`);
          });
        }}
      />
    </AppShell>
  );
}
