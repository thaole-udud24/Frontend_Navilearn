import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { describeApiError } from '@/services/apiError';
import { Archive, Eye, Pencil, Sparkles, Trash2 } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { AddButton } from '@/components/ui/add-button';
import { Input } from '@/components/ui/input';
import { DetailFieldValue, FormField } from '@/components/DialogForm';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DataTablePage } from '@/components/DataTablePage';
import { StatusBadge } from '@/components/StatusBadge';
import { SourceBadge } from '@/components/SourceBadge';
import { ConceptSelect } from '@/components/ConceptSelect';
import { ObjectivesEditor } from '@/components/ObjectivesEditor';
import { TheoryBlockEditor } from '@/components/TheoryBlockEditor';
import { QuestionPicker } from '@/components/QuestionPicker';
import { TheoryBlockViewer } from '@/components/TheoryBlockViewer';
import {
  archiveLesson,
  createLesson,
  listLessons,
  publishLesson,
  removeLesson,
  updateLesson,
} from '@/services/lesson';
import type { Lesson, LessonStatus } from '@/services/lesson/types';

const conceptName = (c: Lesson['concept']) => (typeof c === 'string' ? c : c.name);

const STATUS_LABEL: Record<LessonStatus, string> = {
  draft: 'Nháp',
  published: 'Đã xuất bản',
  archived: 'Lưu trữ',
};
const STATUS_VARIANT: Record<LessonStatus, 'success' | 'neutral' | 'warning'> = {
  draft: 'neutral',
  published: 'success',
  archived: 'warning',
};

type LessonRecord =
  | { mode: 'create'; lesson?: never }
  | { mode: 'view' | 'edit'; lesson: Lesson };

function LessonRecordDialog({
  record,
  onClose,
  onSaved,
}: {
  record: LessonRecord;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { mode, lesson } = record;
  const readOnly = mode === 'view';
  const [title, setTitle] = useState(lesson?.title ?? '');
  const [concept, setConcept] = useState(
    lesson ? (typeof lesson.concept === 'string' ? lesson.concept : lesson.concept._id) : '',
  );
  const [objectives, setObjectives] = useState<string[]>(lesson?.objectives ?? []);
  const [theoryContent, setTheoryContent] = useState(lesson?.theoryContent ?? '');
  const [questions, setQuestions] = useState<string[]>(lesson?.questions ?? []);
  const [estimatedMinutes, setEstimatedMinutes] = useState(String(lesson?.estimatedMinutes ?? 30));
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim()) {
      toast.error('Tên bài học không được để trống');
      return;
    }
    if (!concept) {
      toast.error('Vui lòng chọn môn học');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        concept,
        objectives,
        theoryContent,
        questions,
        estimatedMinutes: Number(estimatedMinutes) || 30,
      };
      if (mode === 'create') await createLesson(payload);
      else if (lesson) await updateLesson(lesson._id, payload);
      toast.success(mode === 'create' ? 'Thêm bài học thành công' : 'Cập nhật bài học thành công');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(describeApiError(err, 'Lưu bài học thất bại'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <RecordFormDialog
      entityName="bài học"
      mode={mode}
      size="lg"
      expandable
      onClose={onClose}
      onSubmit={submit}
      submitting={saving}
      disabled={!title.trim() || !concept}
    >
      <FormField label="Tên bài học" required={!readOnly}>
        {readOnly ? (
          <DetailFieldValue>{title}</DetailFieldValue>
        ) : (
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nhập tên bài học"
          />
        )}
      </FormField>

      <FormField label="Môn học / kiến thức" required={!readOnly}>
        {readOnly ? (
          <DetailFieldValue>{lesson ? conceptName(lesson.concept) : ''}</DetailFieldValue>
        ) : (
          <ConceptSelect value={concept} onChange={setConcept} placeholder="Chọn môn học / kiến thức" />
        )}
      </FormField>

      <FormField label="Thời lượng ước tính (phút)">
        {readOnly ? (
          <DetailFieldValue>{estimatedMinutes}</DetailFieldValue>
        ) : (
          <Input
            type="number"
            min={5}
            max={480}
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(e.target.value)}
            placeholder="Nhập thời lượng ước tính"
            className="w-28"
          />
        )}
      </FormField>

      <FormField label="Trạng thái">
        <DetailFieldValue>
          {lesson ? (
            <span className="inline-flex items-center gap-2">
              <StatusBadge variant={STATUS_VARIANT[lesson.status]}>
                {STATUS_LABEL[lesson.status]}
              </StatusBadge>
              {lesson.source === 'ai' && <SourceBadge source="ai" />}
            </span>
          ) : (
            ''
          )}
        </DetailFieldValue>
      </FormField>

      <FormField label="Sau bài này bạn có thể">
        {readOnly ? (
          <DetailFieldValue emptyLabel="Chưa có mục tiêu">
            {objectives.length > 0 ? (
              <ul className="flex flex-col gap-1">
                {objectives.map((o, i) => (
                  <li key={i}>• {o}</li>
                ))}
              </ul>
            ) : null}
          </DetailFieldValue>
        ) : (
          <ObjectivesEditor value={objectives} onChange={setObjectives} />
        )}
      </FormField>

      <FormField label="Nội dung lý thuyết">
        {readOnly ? (
          <DetailFieldValue emptyLabel="Chưa có nội dung lý thuyết">
            {theoryContent ? <TheoryBlockViewer raw={theoryContent} /> : null}
          </DetailFieldValue>
        ) : (
          <TheoryBlockEditor value={theoryContent} onChange={setTheoryContent} />
        )}
      </FormField>

      <FormField label={`Câu hỏi luyện tập (${questions.length})`}>
        {readOnly ? (
          <DetailFieldValue>
            {questions.length > 0 ? `${questions.length} câu hỏi` : 'Chưa có câu hỏi'}
          </DetailFieldValue>
        ) : (
          <QuestionPicker concept={concept} selected={questions} onChange={setQuestions} />
        )}
      </FormField>
    </RecordFormDialog>
  );
}

export default function LessonAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [tableKey, setTableKey] = useState(0);
  const [record, setRecord] = useState<LessonRecord | null>(null);
  const [deleting, setDeleting] = useState<Lesson | null>(null);

  const reload = () => setTableKey((k) => k + 1);

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await removeLesson(deleting._id);
      toast.success('Xóa bài học thành công');
      reload();
    } catch (err) {
      toast.error(describeApiError(err, 'Xóa bài học thất bại'));
    } finally {
      setDeleting(null);
    }
  };

  const columns: ColumnDef<Lesson>[] = [
    { accessorKey: 'title', header: 'Tên bài học', meta: { enableColumnSearch: true } },
    { id: 'concept', header: 'Môn học', cell: ({ row }) => conceptName(row.original.concept) },
    { id: 'questions', header: 'Số câu hỏi', cell: ({ row }) => row.original.questions.length },
    { accessorKey: 'estimatedMinutes', header: 'Thời lượng (phút)' },
    {
      id: 'status',
      header: 'Trạng thái',
      cell: ({ row }) => (
        <StatusBadge variant={STATUS_VARIANT[row.original.status]}>
          {STATUS_LABEL[row.original.status]}
        </StatusBadge>
      ),
    },
  ];

  return (
    <AppShell
      menu={adminMenu}
      title="Thư viện bài học"
      breadcrumb={['Trang chủ', 'Quản trị nội dung', 'Thư viện bài học']}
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
        <h1 className="text-xl font-bold text-foreground">Thư viện bài học</h1>
        <AddButton onClick={() => setRecord({ mode: 'create' })}>Thêm bài học</AddButton>
      </div>
      <DataTablePage<Lesson>
        key={tableKey}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm theo tên bài học…"
        emptyLabel="Chưa có bài học nào"
        fetcher={async ({ page, pageSize, search }) => {
          // shortcut: BE lesson list has no text-search param yet — fetch one page (cap 100) and
          // filter/paginate client-side; upgrade to a server `q` param if the bank grows past that.
          const res = await listLessons({ page: 1, limit: 100 });
          const filtered = search
            ? res.data.filter((l) => l.title.toLowerCase().includes(search.toLowerCase()))
            : res.data;
          const start = (page - 1) * pageSize;
          return { data: filtered.slice(start, start + pageSize), total: filtered.length };
        }}
        rowActions={[
          { key: 'view', label: 'Xem chi tiết', icon: <Eye />, onSelect: (row) => setRecord({ mode: 'view', lesson: row }) },
          { key: 'edit', label: 'Chỉnh sửa', icon: <Pencil />, onSelect: (row) => setRecord({ mode: 'edit', lesson: row }) },
          {
            key: 'publish',
            label: 'Xuất bản',
            icon: <Sparkles />,
            hidden: (row) => row.status === 'published',
            onSelect: async (row) => {
              await publishLesson(row._id);
              toast.success('Đã xuất bản bài học');
              reload();
            },
          },
          {
            key: 'archive',
            label: 'Lưu trữ',
            icon: <Archive />,
            hidden: (row) => row.status === 'archived',
            onSelect: async (row) => {
              await archiveLesson(row._id);
              toast.success('Đã lưu trữ bài học');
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
        <LessonRecordDialog
          key={`${record.mode}:${record.lesson?._id ?? ''}`}
          record={record}
          onClose={() => setRecord(null)}
          onSaved={reload}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title="Xóa bài học?"
        description={`${deleting?.title ?? 'Bài học này'} sẽ bị xóa khỏi hệ thống.`}
        onConfirm={handleDelete}
      />
    </AppShell>
  );
}
