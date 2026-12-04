import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, FileText, Pencil, Sparkles, Star, Trash2, Upload, X } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { useSelectedSubject } from '@/hooks/useSubjectStore';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { DocumentPreviewDialog } from '@/components/DocumentPreviewDialog';
import { FormField } from '@/components/DialogForm';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { DataTablePage, ClampLine } from '@/components/DataTablePage';
import { EmptyValue } from '@/components/DetailView';
import type { FetchParams } from '@/components/DataTablePage/types';
import {
  analyzeStudentDocument,
  listStudentDocuments,
  removeStudentDocument,
  replaceStudentDocument,
  updateStudentDocument,
  uploadStudentDocument,
} from '@/services/student-document';
import { DOCUMENT_ROLES } from '@/services/student-document/types';
import type { DocumentRole, StudentDocument } from '@/services/student-document/types';
import { ENDPOINTS } from '@/services/endpoints';
import { getKnowledgeTree } from '@/services/knowledge';
import type { StudentSubject } from '@/services/student-subject';
import { toCsv } from '@/utils/csv';
import { saveBlob } from '@/utils/download';
import { describeApiError, toApiError } from '@/services/apiError';
import { DocumentAiResults } from './components/DocumentAiResults';

export const ROLE_LABEL: Record<DocumentRole, string> = {
  SYLLABUS: 'Đề cương',
  TEXTBOOK: 'Giáo trình',
  SLIDES: 'Slide',
  PAST_EXAM: 'Đề thi cũ',
  EXERCISES: 'Bài tập',
  SUPPLEMENT: 'Tài liệu bổ sung',
  ANSWER_KEY: 'Đáp án',
};

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const splitTags = (tags: string) => tags.split(',').map((t) => t.trim()).filter(Boolean);

const conceptName = (c: StudentDocument['concept']) => (typeof c === 'string' || !c ? null : c.name);
const nodeId = (c: StudentDocument['knowledgeNode']) => (typeof c === 'string' ? c : c?._id ?? '');
const courseName = (course: StudentSubject) => course.customTitle || conceptName(course.concept) || 'Môn học';
const NODE_LABEL = { chapter: 'Chương', topic: 'Chủ đề', concept: 'Khái niệm' };

function CourseSelect({ courses, value, onChange, empty, disabled }: {
  courses: StudentSubject[];
  value: string;
  onChange: (value: string) => void;
  empty: string;
  disabled?: boolean;
}) {
  return (
    <Select value={value || 'none'} onValueChange={(id) => onChange(id === 'none' ? '' : id)} disabled={disabled}>
      <SelectTrigger aria-label="Môn học"><SelectValue placeholder="Chọn môn học" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="none">{empty}</SelectItem>
        {courses.map((course) => <SelectItem value={course._id} key={course._id}>{courseName(course)}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function KnowledgeSelect({ subject, value, onChange }: { subject: string; value: string; onChange: (v: string) => void }) {
  const tree = useQuery({
    queryKey: ['my-knowledge', 'tree', subject],
    queryFn: () => getKnowledgeTree(subject),
    enabled: Boolean(subject),
  });
  const nodes = tree.data?.nodes ?? [];
  if (!subject) return null;
  return (
    <Select value={value || 'none'} onValueChange={(id) => onChange(id === 'none' ? '' : id)}>
      <SelectTrigger aria-label="Chương, chủ đề hoặc khái niệm liên kết"><SelectValue placeholder="Chọn kiến thức liên kết" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Chưa phân loại</SelectItem>
        {value && !nodes.some((node) => node.id === value) && <SelectItem value={value}>Kiến thức đã liên kết</SelectItem>}
        {nodes.map((node) => (
          <SelectItem key={node.id} value={node.id}>{NODE_LABEL[node.level]} · {node.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

async function loadMatchingDocuments(studentSubject: string | undefined, search: string, searchContent = false) {
  const params = {
    limit: 100,
    studentSubject,
    contentSearch: searchContent ? search.trim().slice(0, 200) || undefined : undefined,
  };
  const firstPage = await listStudentDocuments({ ...params, page: 1 });
  const documents = [...firstPage.data];
  const totalPages = firstPage.meta?.totalPages ?? 1;
  for (let page = 2; page <= totalPages; page += 1) {
    const result = await listStudentDocuments({ ...params, page });
    documents.push(...result.data);
  }

  const query = search.trim().toLowerCase();
  return !searchContent && query
    ? documents.filter((doc) =>
        [doc.title, doc.description ?? '', ...doc.tags].some((value) => value.toLowerCase().includes(query)),
      )
    : documents;
}

// Treat values entered by students as text when CSV is opened in a spreadsheet.
const csvText = (value: string) => (/^\s*[=+@-]|^[\t\r\n]/.test(value) ? `'${value}` : value);

function RoleSelect({ value, onChange }: { value: DocumentRole; onChange: (v: DocumentRole) => void }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as DocumentRole)}>
      <SelectTrigger aria-label="Loại tài liệu">
        <SelectValue placeholder="Chọn loại tài liệu" />
      </SelectTrigger>
      <SelectContent>
        {DOCUMENT_ROLES.map((role) => (
          <SelectItem key={role} value={role}>
            {ROLE_LABEL[role]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type DocumentRecord = { mode: 'create' } | { mode: 'view' | 'edit'; doc: StudentDocument };

function DocumentRecordDialog({ record, courses, initialSubject, onClose, onSaved }: {
  record: DocumentRecord;
  courses: StudentSubject[];
  initialSubject: string;
  onClose: () => void;
  onSaved: (saved?: StudentDocument) => void;
}) {
  const { mode } = record;
  const doc = record.mode === 'create' ? null : record.doc;
  const view = mode === 'view';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [title, setTitle] = useState(doc?.title ?? '');
  const [documentRole, setDocumentRole] = useState<DocumentRole>(doc?.documentRole ?? 'SUPPLEMENT');
  const [description, setDescription] = useState(doc?.description ?? '');
  const [tags, setTags] = useState(doc?.tags.join(', ') ?? '');
  const [subject, setSubject] = useState(doc ? doc.studentSubject ?? '' : initialSubject);
  const [knowledge, setKnowledge] = useState(nodeId(doc?.knowledgeNode));
  const [important, setImportant] = useState(doc?.important ?? false);
  const fileError = file && (!/\.(pdf|docx)$/i.test(file.name) ? 'Chọn tệp PDF hoặc DOCX.'
    : file.size > 20 * 1024 * 1024 ? 'Tệp tối đa 20 MB.' : '');
  const linkedCourse = courses.find((course) => course._id === subject);
  const linkedCourseName = linkedCourse ? courseName(linkedCourse) : conceptName(doc?.concept);
  const linkedKnowledge = doc?.knowledgeNode;
  const knowledgeName = linkedKnowledge && typeof linkedKnowledge !== 'string'
    ? linkedKnowledge.name : knowledge ? 'Kiến thức đã liên kết' : 'Chưa phân loại';

  const handleSelectFile = (selectedFile: File | null) => {
    setFile(selectedFile);
    if (selectedFile && !title.trim()) {
      setTitle(selectedFile.name.replace(/\.(pdf|docx)$/i, ''));
    }
  };

  const mutation = useMutation({
    mutationFn: () => {
      const fields = { title: title.trim(), documentRole, description, tags: splitTags(tags), important };
      if (doc) {
        return updateStudentDocument(doc._id, {
          ...fields,
          studentSubject: doc.studentSubject ? undefined : subject || undefined,
          knowledgeNode: knowledge || null,
        });
      }
      if (!file) throw new Error('Chọn tệp PDF hoặc DOCX.');
      return uploadStudentDocument({
        ...fields, file, description: description || undefined, studentSubject: subject,
        knowledgeNode: knowledge || undefined,
      });
    },
    onSuccess: (saved) => {
      toast.success(doc ? 'Cập nhật tài liệu thành công' : 'Thêm tài liệu thành công');
      onClose();
      onSaved(saved);
    },
    onError: (err) => toast.error(describeApiError(err, (doc ? 'Cập nhật thất bại' : 'Tải lên thất bại'))),
  });
  const displayValue = (value: string) => (
    <div className="min-h-9 rounded-control border border-border bg-muted/40 px-3 py-2 font-normal whitespace-pre-wrap [overflow-wrap:anywhere]">
      {value || '—'}
    </div>
  );

  return (
    <RecordFormDialog
      entityName="tài liệu"
      mode={mode}
      size="lg"
      onClose={onClose}
      onSubmit={() => mutation.mutate()}
      submitting={mutation.isPending}
      disabled={!title.trim() || (!doc && (!file || !subject || Boolean(fileError)))}
    >
      <FormField label="Tệp tài liệu" required={!doc}>
        {doc ? displayValue(doc.originalName) : file ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <FileText className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Chọn tệp khác"
              onClick={() => setFile(null)}
              className="h-8 shrink-0 px-2 text-muted-foreground hover:text-danger"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleSelectFile(e.dataTransfer.files?.[0] ?? null);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${
              dragActive
                ? 'border-primary bg-primary/10'
                : 'border-border bg-muted/25 hover:border-primary/60 hover:bg-muted/40'
            }`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Upload className="h-5 w-5" />
            </span>
            <span className="text-sm font-medium text-foreground">
              Nhấp để chọn tệp hoặc kéo thả vào đây
            </span>
            <span className="text-xs text-muted-foreground">Hỗ trợ PDF, DOCX · Tối đa 20 MB</span>
            <Input
              ref={fileInputRef}
              type="file"
              className="sr-only"
              aria-label="Tệp tài liệu"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
            />
          </div>
        )}
        {fileError && <p role="alert" className="text-sm text-danger">{fileError}</p>}
      </FormField>

      <FormField label="Tên tài liệu" required={!view}>
        {view ? displayValue(title) : (
          <Input
            placeholder="Nhập tên tài liệu"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        )}
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Môn học" required={!doc}>
          {view || doc?.studentSubject ? displayValue(linkedCourseName ?? (subject ? 'Môn học đã gắn' : 'Chưa gắn môn')) : (
            <CourseSelect
              courses={courses}
              value={subject}
              empty={linkedCourseName ?? 'Chọn môn học'}
              onChange={(id) => { setSubject(id); setKnowledge(''); }}
            />
          )}
        </FormField>
        <FormField label="Loại tài liệu">
          {view ? displayValue(ROLE_LABEL[documentRole]) : <RoleSelect value={documentRole} onChange={setDocumentRole} />}
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Kiến thức liên kết">
          {view || !subject ? displayValue(knowledgeName) : (
            <KnowledgeSelect subject={subject} value={knowledge} onChange={setKnowledge} />
          )}
        </FormField>
        <FormField label="Thẻ">
          {view ? displayValue(tags) : (
            <Input placeholder="Nhập thẻ" value={tags} onChange={(event) => setTags(event.target.value)} />
          )}
        </FormField>
      </div>

      <FormField label="Mô tả">
        {view ? displayValue(description) : (
          <textarea
            rows={3}
            placeholder="Nhập mô tả"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="flex min-h-[76px] w-full rounded-control border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        )}
      </FormField>
      <FormField label="Đánh dấu quan trọng">
        {view ? displayValue(important ? 'Có' : 'Không') : (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/25 px-3.5 py-2.5 transition-colors hover:bg-muted/40">
            <input
              type="checkbox"
              aria-label="Đánh dấu quan trọng"
              checked={important}
              onChange={(event) => setImportant(event.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
            />
            <Star className={`h-4 w-4 shrink-0 ${important ? 'fill-amber-400 text-amber-500' : 'text-muted-foreground'}`} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Ưu tiên hiển thị và gợi ý khi ôn tập</p>
            </div>
          </div>
        )}
      </FormField>
    </RecordFormDialog>
  );
}

export default function MyDocumentsPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [tableKey, setTableKey] = useState(0);
  const [searchContent, setSearchContent] = useState(false);
  const { selectedSubjectId, selectedSubject, subjects: courses, loaded: coursesLoaded, error: courseError, reload: reloadCourses } = useSelectedSubject();
  const [courseSelection, setCourseSelection] = useState<string>();
  const subjectFilter = courseSelection ?? selectedSubject?._id ?? '';
  const scopePending = courseSelection === undefined && Boolean(selectedSubjectId) && !selectedSubject;
  const [preview, setPreview] = useState<StudentDocument | null>(null);
  const [analysis, setAnalysis] = useState<StudentDocument | null>(null);
  const [record, setRecord] = useState<DocumentRecord | null>(null);
  const [versionDoc, setVersionDoc] = useState<StudentDocument | null>(null);
  const [replacement, setReplacement] = useState<File | null>(null);
  const [versionError, setVersionError] = useState('');
  const [replacing, setReplacing] = useState(false);
  const [deleting, setDeleting] = useState<StudentDocument | null>(null);
  const [analyzedDoc, setAnalyzedDoc] = useState<StudentDocument | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);

  const fetchDocuments = useCallback(async ({ page, pageSize, search }: FetchParams) => {
    const studentSubject = subjectFilter || undefined;
    if (!searchContent && search.trim()) {
      const filtered = await loadMatchingDocuments(studentSubject, search);
      const start = (page - 1) * pageSize;
      return { data: filtered.slice(start, start + pageSize), total: filtered.length };
    }
    const result = await listStudentDocuments({
      page,
      limit: pageSize,
      studentSubject,
      ...(searchContent ? { contentSearch: search.trim().slice(0, 200) || undefined } : {}),
    });
    return { data: result.data, total: result.meta?.total ?? result.data.length };
  }, [searchContent, subjectFilter]);

  const reload = () => setTableKey((k) => k + 1);

  const exportCsv = async (search: string) => {
    setExportingCsv(true);
    try {
      const documents = await loadMatchingDocuments(subjectFilter || undefined, search, searchContent);
      if (documents.length === 0) {
        toast.info('Không có tài liệu phù hợp để xuất');
        return;
      }

      const csv = toCsv(documents, [
        { header: 'Tên tài liệu', value: (doc) => csvText(doc.title) },
        { header: 'Tệp hiện tại', value: (doc) => csvText(doc.originalName) },
        { header: 'Loại tài liệu', value: (doc) => ROLE_LABEL[doc.documentRole] },
        { header: 'Môn', value: (doc) => csvText(conceptName(doc.concept) ?? '') },
        { header: 'Mô tả', value: (doc) => csvText(doc.description ?? '') },
        { header: 'Thẻ', value: (doc) => csvText(doc.tags.join(', ')) },
        { header: 'Trạng thái xử lý', value: (doc) => doc.processingStatus ?? 'UPLOADED' },
        { header: 'Dung lượng (byte)', value: (doc) => doc.sizeBytes },
        { header: 'Ngày tải phiên bản hiện tại', value: (doc) => doc.uploadedAt ?? doc.createdAt },
      ]);
      saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'tai-lieu-cua-toi.csv');
      toast.success(`Đã xuất ${documents.length} tài liệu`);
    } catch {
      toast.error('Không thể xuất dữ liệu. Vui lòng thử lại.');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleAnalyze = async (doc: StudentDocument) => {
    try {
      const updated = await analyzeStudentDocument(doc._id);
      setAnalyzedDoc(updated);
      reload();
      if (updated.processingStatus === 'READY') toast.success('Phân tích tài liệu thành công');
      else toast.warning('Không trích xuất được văn bản (tệp là ảnh quét hoặc có mật khẩu)');
    } catch (err) {
      toast.error(describeApiError(err, 'Phân tích tài liệu thất bại'));
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await removeStudentDocument(deleting._id);
      toast.success('Đã gỡ tài liệu khỏi danh sách của bạn');
      reload();
    } catch (err) {
      const apiErr = toApiError(err);
      if (apiErr.code === 'DOCUMENT_IN_USE') {
        toast.error(apiErr.message, {
          description: apiErr.fieldErrors?.length
            ? `Đang dùng trong mục tiêu ${apiErr.fieldErrors.map((e) => e.message).join(', ')}, hãy gỡ khỏi mục tiêu trước`
            : undefined,
        });
      } else {
        toast.error(describeApiError(err, 'Xóa thất bại'));
      }
    } finally {
      setDeleting(null);
    }
  };

  const columns: ColumnDef<StudentDocument>[] = [
    {
      accessorKey: 'title',
      header: 'Tên tài liệu',
      meta: { enableColumnSearch: true },
      cell: ({ row }) => (
        <span className="flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> {row.original.title}
          {row.original.important && <Star size={14} aria-label="Quan trọng" className="fill-warning text-warning" />}
        </span>
      ),
    },
    {
      id: 'documentRole',
      header: 'Loại tài liệu',
      cell: ({ row }) => <StatusBadge variant="info">{ROLE_LABEL[row.original.documentRole]}</StatusBadge>,
    },
    {
      id: 'concept',
      header: 'Môn',
      cell: ({ row }) => {
        const course = courses.find((item) => item._id === row.original.studentSubject);
        const node = row.original.knowledgeNode;
        return <div>
          {course ? courseName(course) : conceptName(row.original.concept) || <EmptyValue />}
          {node && typeof node !== 'string' && <p className="text-xs text-muted-foreground">{NODE_LABEL[node.level]} · {node.name}</p>}
        </div>;
      },
    },
    {
      accessorKey: 'description',
      header: 'Mô tả',
      cell: ({ getValue }) => {
        const v = getValue<string>();
        return v?.trim() ? <ClampLine text={v} /> : <EmptyValue />;
      },
    },
    {
      id: 'tags',
      header: 'Thẻ',
      cell: ({ row }) =>
        row.original.tags.length > 0 ? (
          <span className="flex flex-wrap gap-1">
            {row.original.tags.map((tag) => (
              <StatusBadge key={tag} variant="info">
                {tag}
              </StatusBadge>
            ))}
          </span>
        ) : (
          <EmptyValue />
        ),
    },
    {
      id: 'processingStatus',
      header: 'Xử lý',
      cell: ({ row }) => {
        const st = row.original.processingStatus ?? 'UPLOADED';
        if (st === 'READY') return <StatusBadge variant="success">Sẵn sàng</StatusBadge>;
        if (st === 'FAILED_NO_TEXT') return <StatusBadge variant="danger">Không đọc được chữ</StatusBadge>;
        if (st === 'EXTRACTING') return <StatusBadge variant="info">Đang trích xuất</StatusBadge>;
        return <StatusBadge variant="warning">Chưa phân tích</StatusBadge>;
      },
    },
    { id: 'size', header: 'Dung lượng', cell: ({ row }) => formatSize(row.original.sizeBytes) },
  ];

  return (
    <AppShell
      menu={studentMenu}
      title="Tài liệu của tôi"
      breadcrumb={['Trang chủ', 'Tài liệu của tôi']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Tài liệu của tôi</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Tài liệu ôn thi riêng của bạn (PDF/DOCX, tối đa 20 MB mỗi tệp và 30 tài liệu mỗi môn). Chỉ bạn
            thấy được tài liệu này — có thể gắn vào mục tiêu ôn thi của bạn.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CourseSelect
            courses={courses}
            value={subjectFilter}
            onChange={setCourseSelection}
            empty={scopePending ? 'Môn học đã chọn' : 'Tất cả môn học'}
            disabled={!coursesLoaded}
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={searchContent} onChange={(event) => setSearchContent(event.target.checked)} />
            Tìm trong nội dung
          </label>
          <Button type="button" disabled={scopePending} onClick={() => setRecord({ mode: 'create' })}>
            <Upload className="h-4 w-4" /> Tải lên
          </Button>
        </div>
      </div>
      {courseError && (!coursesLoaded || scopePending) && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-danger">
            {scopePending ? 'Không tải được môn học đã chọn.' : 'Không tải được danh sách môn học.'}
          </p>
          <Button type="button" variant="outline" onClick={() => void reloadCourses()}>Thử lại</Button>
        </div>
      )}
      {scopePending && !courseError && (
        <p role="status" className="text-sm text-muted-foreground">Đang tải môn học đã chọn…</p>
      )}
      {!scopePending && <DataTablePage<StudentDocument>
        key={`${tableKey}:${subjectFilter}:${searchContent}`}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder={searchContent ? 'Tìm trong văn bản đã phân tích…' : 'Tìm theo tên tài liệu…'}
        emptyLabel="Bạn chưa tải lên tài liệu nào"
        onExportCsv={exportCsv}
        isExportingCsv={exportingCsv}
        fetcher={fetchDocuments}
        rowActions={[
          { key: 'details', label: 'Xem chi tiết', icon: <Eye />, onSelect: (doc) => setRecord({ mode: 'view', doc }) },
          { key: 'analysis', label: 'Xem kết quả AI', icon: <Sparkles />, onSelect: setAnalysis },
          {
            key: 'analyze',
            label: 'Phân tích tài liệu',
            icon: <Sparkles />,
            onSelect: (row) => handleAnalyze(row),
          },
          {
            key: 'view',
            label: 'Xem nội dung và tải xuống',
            icon: <Eye />,
            onSelect: setPreview,
          },
          { key: 'edit', label: 'Chỉnh sửa', icon: <Pencil />, onSelect: (doc) => setRecord({ mode: 'edit', doc }) },
          {
            key: 'versions',
            label: 'Lịch sử và thay phiên bản',
            icon: <Pencil />,
            onSelect: (row) => {
              setReplacement(null);
              setVersionError('');
              setVersionDoc(row);
            },
          },
          { key: 'delete', label: 'Xoá', icon: <Trash2 />, danger: true, onSelect: (row) => setDeleting(row) },
        ]}
      />}

      <Dialog open={!!analyzedDoc} onOpenChange={(v) => !v && setAnalyzedDoc(null)}>
        <DialogContent size="md" className="tw-scope">
          <DialogHeader>
            <DialogTitle>Kết quả phân tích tài liệu</DialogTitle>
          </DialogHeader>
          {analyzedDoc && (
            <div className="flex flex-col gap-3 py-2 text-sm">
              <div>
                <p className="font-semibold text-foreground">{analyzedDoc.title}</p>
                <p className="text-xs text-muted-foreground">
                  Trạng thái: {analyzedDoc.processingStatus ?? 'UPLOADED'}
                </p>
              </div>
              {analyzedDoc.extractedSummary && (
                <div className="rounded-lg bg-muted/40 p-3 text-xs text-foreground">
                  <p className="mb-1 font-semibold text-muted-foreground">Tóm tắt trích xuất:</p>
                  <p>{analyzedDoc.extractedSummary}</p>
                </div>
              )}
              {(analyzedDoc.detectedTopics?.length ?? 0) > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Chủ đề nhận diện:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {analyzedDoc.detectedTopics!.map((t) => (
                      <StatusBadge key={t} variant="info">
                        {t}
                      </StatusBadge>
                    ))}
                  </div>
                </div>
              )}
              {(analyzedDoc.suggestedConcepts?.length ?? 0) > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-muted-foreground">
                    Kiến thức gợi ý ánh xạ ({analyzedDoc.suggestedConcepts!.length}):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {analyzedDoc.suggestedConcepts!.map((c) => {
                      const label = typeof c === 'string' ? c : c.name;
                      const key = typeof c === 'string' ? c : c._id;
                      return (
                        <StatusBadge key={key} variant="success">
                          {label}
                        </StatusBadge>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button type="button" onClick={() => setAnalyzedDoc(null)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {record && (
        <DocumentRecordDialog
          key={record.mode === 'create' ? 'create' : `${record.mode}:${record.doc._id}`}
          record={record}
          courses={courses}
          initialSubject={subjectFilter}
          onClose={() => setRecord(null)}
          onSaved={(saved) => {
            if (saved?.studentSubject && subjectFilter && saved.studentSubject !== subjectFilter) {
              setCourseSelection(saved.studentSubject);
            }
            reload();
          }}
        />
      )}
      {preview && <DocumentPreviewDialog
        title={preview.title} filename={preview.originalName} mimeType={preview.mimeType} description={preview.description}
        endpoint={ENDPOINTS.studentDocuments.detail(preview._id)} onClose={() => setPreview(null)}
      />}
      {analysis && <DocumentAiResults document={analysis} onClose={() => setAnalysis(null)} />}
      <Dialog open={!!versionDoc} onOpenChange={(open) => !open && !replacing && setVersionDoc(null)}>
        <DialogContent size="md" className="tw-scope">
          <DialogHeader>
            <DialogTitle>Lịch sử phiên bản</DialogTitle>
          </DialogHeader>
          {versionDoc && (
            <ul className="max-h-48 space-y-2 overflow-auto text-sm">
              {[
                {
                  originalName: versionDoc.originalName,
                  uploadedAt: versionDoc.uploadedAt ?? versionDoc.createdAt,
                  processingStatus: versionDoc.processingStatus,
                },
                ...(versionDoc.versions ?? []).slice().reverse(),
              ].map((version, index) => (
                <li key={`${version.uploadedAt}-${index}`}>
                  <p>{version.originalName}{index === 0 && ' (hiện tại)'}</p>
                  <p>{new Date(version.uploadedAt).toLocaleString('vi-VN')} · {version.processingStatus ?? 'UPLOADED'}</p>
                </li>
              ))}
            </ul>
          )}
          <label className="space-y-2 text-sm">
            <span>Chọn phiên bản mới (PDF/DOCX, tối đa 20 MB)</span>
            <input type="file" accept=".pdf,.docx" disabled={replacing}
              onChange={(event) => {
                setVersionError('');
                setReplacement(event.target.files?.[0] ?? null);
              }} />
          </label>
          {versionError && <p role="alert" className="text-sm text-danger">{versionError}</p>}
          <DialogFooter>
            <Button type="button" disabled={!replacement || replacing} onClick={async () => {
              if (!versionDoc || !replacement) return;
              if (replacement.size > 20 * 1024 * 1024) {
                setVersionError('Tệp tối đa 20 MB.');
                return;
              }
              setReplacing(true);
              setVersionError('');
              try {
                const updated = await replaceStudentDocument(versionDoc._id, replacement);
                setVersionDoc(null);
                reload();
                if (updated.processingStatus === 'READY') {
                  toast.success('Đã thay phiên bản tài liệu');
                } else if (updated.processingStatus === 'FAILED_NO_TEXT') {
                  toast.warning('Đã thay phiên bản. Không đọc được văn bản trong tệp mới.');
                } else {
                  toast.warning('Đã thay phiên bản. Bạn có thể thử phân tích lại từ danh sách.');
                }
              } catch (err) {
                setVersionError(describeApiError(err, 'Tài liệu đã được thay đổi, vui lòng tải lại trang'));
              } finally {
                setReplacing(false);
              }
            }}>{replacing ? 'Đang tải lên và xử lý…' : 'Thay phiên bản'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title="Xóa tài liệu?"
        description="Tài liệu sẽ được gỡ khỏi danh sách của bạn."
        onConfirm={handleDelete}
      />
    </AppShell>
  );
}
