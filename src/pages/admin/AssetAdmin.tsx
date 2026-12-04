import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { describeApiError, toApiError } from '@/services/apiError';
import { Eye, FileText, FolderTree, Pencil, Sparkles, Star, Trash2, Upload } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { FormField } from '@/components/DialogForm';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { DataTablePage, ClampLine } from '@/components/DataTablePage';
import type { FetchParams } from '@/components/DataTablePage/types';
import { ConceptSelect } from '@/components/ConceptSelect';
import { listAssets, removeAsset, updateAsset, uploadAsset, importAssets } from '@/services/asset';
import { DOCUMENT_ROLES } from '@/services/asset/types';
import type { Asset, DocumentRole, ProcessingStatus } from '@/services/asset/types';
import { ROLE_LABEL } from '@/pages/student/MyDocuments';
import { DocumentPreviewDialog } from '@/components/DocumentPreviewDialog';
import { ENDPOINTS } from '@/services/endpoints';
import { EmptyValue } from '@/components/DetailView';

function DocumentRoleSelect({ value, onChange }: { value: DocumentRole; onChange: (v: DocumentRole) => void }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as DocumentRole)}>
      <SelectTrigger>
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

const conceptId = (c: Asset['concept']) => (!c ? '' : typeof c === 'string' ? c : c._id);
const conceptName = (c: Asset['concept']) => (!c ? '' : typeof c === 'string' ? c : c.name);

const PROCESSING_LABEL: Record<ProcessingStatus, { label: string; variant: 'warning' | 'success' | 'danger' }> = {
  pending: { label: 'Chờ xử lý', variant: 'warning' },
  processed: { label: 'Đã xử lý', variant: 'success' },
  error: { label: 'Lỗi xử lý', variant: 'danger' },
};

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const formatDateTime = (iso: string) => new Date(iso).toLocaleString('vi-VN');

async function fetchAssets({ page, pageSize, search }: FetchParams) {
  // shortcut: BE asset list has no text-search param yet — fetch one page (cap 100) and
  // filter/paginate client-side; upgrade to a server `q` param if the bank grows past that.
  const res = await listAssets({ page: 1, limit: 100 });
  const filtered = search
    ? res.data.filter((a) => a.title.toLowerCase().includes(search.toLowerCase()))
    : res.data;
  const start = (page - 1) * pageSize;
  return { data: filtered.slice(start, start + pageSize), total: filtered.length };
}

const splitTags = (tags: string) => tags.split(',').map((t) => t.trim()).filter(Boolean);

type AssetRecord = { mode: 'create'; asset?: never } | { mode: 'view' | 'edit'; asset: Asset };

function AssetRecordDialog({ record, onClose, onSaved }: {
  record: AssetRecord;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { mode, asset } = record;
  const readOnly = mode === 'view';
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState(asset?.title ?? '');
  const [concept, setConcept] = useState(asset ? conceptId(asset.concept) : '');
  const [documentRole, setDocumentRole] = useState<DocumentRole>(asset?.documentRole ?? 'SUPPLEMENT');
  const [description, setDescription] = useState(asset?.description ?? '');
  const [tags, setTags] = useState(asset?.tags.join(', ') ?? '');
  const [important, setImportant] = useState(asset?.important ?? false);
  const [studentVisible, setStudentVisible] = useState(asset?.studentVisible ?? true);

  const mutation = useMutation({
    mutationFn: () => {
      const fields = {
        title: title.trim(), concept: concept || undefined, documentRole, description,
        tags: splitTags(tags), important, studentVisible,
      };
      if (mode === 'edit') return updateAsset(asset._id, fields);
      if (mode === 'create' && file) return uploadAsset({ ...fields, description: description || undefined, file });
      throw new Error('Vui lòng chọn tệp');
    },
    onSuccess: () => {
      toast.success(mode === 'create' ? 'Thêm tài liệu thành công' : 'Cập nhật tài liệu thành công');
      onClose();
      onSaved();
    },
    onError: (error) => toast.error(describeApiError(error, mode === 'create'
      ? 'Tệp không đúng định dạng hoặc vượt quá dung lượng cho phép'
      : 'Cập nhật thất bại')),
  });

  const displayValue = (value: string) => (
    <span className="min-h-9 whitespace-pre-wrap rounded-control border border-border bg-muted/40 px-3 py-2 font-normal [overflow-wrap:anywhere]">
      {value || <EmptyValue />}
    </span>
  );

  return (
    <RecordFormDialog
      entityName="tài liệu nguồn"
      mode={mode}
      onClose={onClose}
      onSubmit={() => mutation.mutate()}
      submitting={mutation.isPending}
      disabled={!title.trim() || (mode === 'create' && !file)}
    >
      <FormField label="Tệp tài liệu" required={mode === 'create'}>
        {asset ? displayValue(asset.originalName) : (
          <Input
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(event) => {
              const selectedFile = event.target.files?.[0] ?? null;
              setFile(selectedFile);
              if (selectedFile && !title) setTitle(selectedFile.name.replace(/\.(pdf|docx)$/i, ''));
            }}
          />
        )}
      </FormField>
      <FormField label="Tên tài liệu" required={!readOnly}>
        {readOnly ? displayValue(title) : <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Nhập tên tài liệu" />}
      </FormField>
      <FormField label="Loại tài liệu">
        {readOnly ? displayValue(ROLE_LABEL[documentRole]) : (
          <DocumentRoleSelect value={documentRole} onChange={setDocumentRole} />
        )}
      </FormField>
      <FormField label="Môn học">
        {readOnly ? displayValue(asset ? conceptName(asset.concept) : '') : (
          <ConceptSelect value={concept} onChange={setConcept} placeholder="Chọn môn học" />
        )}
      </FormField>
      <FormField label="Tài liệu quan trọng">
        {readOnly ? displayValue(important ? 'Có' : 'Không') : (
          <Checkbox checked={important} onCheckedChange={(value) => setImportant(value === true)} />
        )}
      </FormField>
      <FormField label="Xuất bản cho sinh viên">
        {readOnly ? displayValue(studentVisible ? 'Đã xuất bản' : 'Đã ẩn') : (
          <Checkbox checked={studentVisible} onCheckedChange={(value) => setStudentVisible(value === true)} />
        )}
      </FormField>
      <FormField label="Mô tả">
        {readOnly ? displayValue(description) : (
          <Input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Nhập mô tả" />
        )}
      </FormField>
      <FormField label="Thẻ">
        {readOnly ? displayValue(tags) : (
          <Input
            placeholder="Nhập thẻ"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
          />
        )}
      </FormField>
      <FormField label="Dung lượng">
        {displayValue(asset ? formatSize(asset.sizeBytes) : file ? formatSize(file.size) : '')}
      </FormField>
      <FormField label="Trạng thái xử lý">
        {displayValue(asset ? PROCESSING_LABEL[asset.processingStatus].label : '')}
      </FormField>
      <FormField label="Ngày tải lên">
        {displayValue(asset ? formatDateTime(asset.createdAt) : '')}
      </FormField>
      <FormField label="Cập nhật lần cuối">
        {displayValue(asset ? formatDateTime(asset.updatedAt) : '')}
      </FormField>
    </RecordFormDialog>
  );
}

/** Bulk import: pick several files at once, optionally override the target subject/concept for all
 * of them, then submit — the backend matches each file to the manifest by its original filename. */
function ImportDialog({ open, onOpenChange, onImported }: { open: boolean; onOpenChange: (v: boolean) => void; onImported: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [concept, setConcept] = useState('');

  const mutation = useMutation({
    mutationFn: () => importAssets(files, concept || undefined, []),
    onSuccess: (report) => {
      toast.success(`Nhập thành công ${report.createdCount} tài liệu`);
      if (report.errorCount > 0) {
        report.errors.forEach((e) => toast.error(`${e.file}: ${e.message}`));
      }
      setFiles([]);
      setConcept('');
      onOpenChange(false);
      onImported();
    },
    onError: (err) => toast.error(describeApiError(err, 'Nhập hàng loạt thất bại')),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" className="tw-scope">
        <DialogHeader>
          <DialogTitle>Nhập hàng loạt tài liệu nguồn</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <Input
            type="file"
            multiple
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
          <ConceptSelect value={concept} onChange={setConcept} placeholder="Chọn môn học áp dụng cho tất cả" />
          <p className="text-xs text-muted-foreground">Tên tài liệu sẽ lấy theo tên tệp.</p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button type="button" disabled={files.length === 0 || mutation.isPending} onClick={() => mutation.mutate()}>
            <Upload className="h-4 w-4" /> Nhập {files.length > 0 ? `(${files.length})` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A2 bulk "Gắn vào kho tri thức": tags several selected documents to one concept at once by
 * looping the same single-asset update endpoint used by EditDialog — no separate bulk endpoint
 * needed for this volume. */
function BulkConceptDialog({
  assets,
  onOpenChange,
  onDone,
}: {
  assets: Asset[];
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const [concept, setConcept] = useState('');
  const [saving, setSaving] = useState(false);

  const apply = async () => {
    if (!concept) return;
    setSaving(true);
    try {
      await Promise.all(assets.map((a) => updateAsset(a._id, { concept })));
      toast.success(`Đã gắn ${assets.length} tài liệu vào kho tri thức`);
      setConcept('');
      onOpenChange(false);
      onDone();
    } catch (err) {
      toast.error(describeApiError(err, 'Gắn vào kho tri thức thất bại'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={assets.length > 0} onOpenChange={onOpenChange}>
      <DialogContent size="md" className="tw-scope">
        <DialogHeader>
          <DialogTitle>Gắn {assets.length} tài liệu vào kho tri thức</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <ConceptSelect value={concept} onChange={setConcept} placeholder="Chọn kiến thức/môn học" />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button type="button" disabled={!concept || saving} onClick={apply}>
            <FolderTree className="h-4 w-4" /> Gắn vào kho tri thức
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AssetAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [tableKey, setTableKey] = useState(0);
  const [record, setRecord] = useState<AssetRecord | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [preview, setPreview] = useState<Asset | null>(null);
  const [deleting, setDeleting] = useState<Asset | null>(null);
  const [bulkConceptTargets, setBulkConceptTargets] = useState<Asset[]>([]);

  const reload = () => setTableKey((k) => k + 1);

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await removeAsset(deleting._id);
      toast.success('Xóa tài liệu thành công');
      reload();
    } catch (err) {
      const apiErr = toApiError(err);
      if (apiErr.code === 'DOCUMENT_IN_USE') {
        toast.error(apiErr.message, {
          description: apiErr.fieldErrors?.length
            ? `Đang dùng trong ${apiErr.fieldErrors.length} mục tiêu`
            : undefined,
        });
      } else {
        toast.error(describeApiError(err, 'Xóa thất bại'));
      }
    } finally {
      setDeleting(null);
    }
  };

  const columns: ColumnDef<Asset>[] = [
    {
      accessorKey: 'title',
      header: 'Tên tài liệu',
      meta: { enableColumnSearch: true },
      cell: ({ row }) => (
        <span className="flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> {row.original.title}
        </span>
      ),
    },
    {
      id: 'concept',
      header: 'Môn học',
      cell: ({ row }) => conceptName(row.original.concept) || <EmptyValue />,
    },
    {
      id: 'documentRole',
      header: 'Loại tài liệu',
      cell: ({ row }) => <StatusBadge variant="info">{ROLE_LABEL[row.original.documentRole]}</StatusBadge>,
    },
    {
      id: 'studentVisible',
      header: 'Xuất bản cho SV',
      cell: ({ row }) =>
        row.original.studentVisible ? (
          <StatusBadge variant="success">Đã xuất bản</StatusBadge>
        ) : (
          <StatusBadge variant="neutral">Đã ẩn</StatusBadge>
        ),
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
      id: 'important',
      header: 'Quan trọng',
      cell: ({ row }) =>
        row.original.important ? (
          <Star className="h-4 w-4 fill-warning text-warning" aria-label="Quan trọng" />
        ) : (
          <EmptyValue label="Không quan trọng" />
        ),
    },
    {
      id: 'processingStatus',
      header: 'Xử lý',
      cell: ({ row }) => {
        const { label, variant } = PROCESSING_LABEL[row.original.processingStatus];
        return <StatusBadge variant={variant}>{label}</StatusBadge>;
      },
    },
    { id: 'size', header: 'Dung lượng', cell: ({ row }) => formatSize(row.original.sizeBytes) },
  ];

  return (
    <AppShell
      menu={adminMenu}
      title="Tài liệu nguồn"
      breadcrumb={['Trang chủ', 'Quản trị nội dung', 'Tài liệu nguồn']}
      userName={user?.fullName ?? ''}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-foreground">Tài liệu nguồn</h1>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" /> Nhập hàng loạt
          </Button>
          <Button type="button" onClick={() => setRecord({ mode: 'create' })}>
            <Upload className="h-4 w-4" /> Tải lên
          </Button>
        </div>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        Chỉ nhận PDF/DOCX, tối đa 20 MB. Hệ thống chưa hỗ trợ trích xuất văn bản (OCR) — tài liệu lưu nguyên
        file để tải/xem lại, chưa dùng để AI đọc nội dung.
      </p>
      <DataTablePage<Asset>
        key={tableKey}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm theo tên tài liệu…"
        emptyLabel="Chưa có tài liệu nào"
        fetcher={fetchAssets}
        rowActions={[
          { key: 'view', label: 'Xem chi tiết', icon: <Eye />, onSelect: (asset) => setRecord({ mode: 'view', asset }) },
          {
            key: 'preview',
            label: 'Xem nội dung và tải xuống',
            icon: <Eye />,
            onSelect: setPreview,
          },
          { key: 'edit', label: 'Chỉnh sửa', icon: <Pencil />, onSelect: (asset) => setRecord({ mode: 'edit', asset }) },
          {
            key: 'generate-questions',
            label: 'Sinh câu hỏi (theo môn học của tài liệu)',
            icon: <Sparkles />,
            hidden: (row) => !conceptId(row.concept),
            // UC-QBK-09's generator only ever reads the Concept's own name, never a document's
            // content — there is no document-grounded generation pipeline to pre-fill from, so this
            // only pre-fills the real môn học/kiến thức this asset is tagged to, not the document itself.
            onSelect: (row) => navigate(`${PATHS.admin.questions}?genConcept=${conceptId(row.concept)}`),
          },
          { key: 'delete', label: 'Xoá', icon: <Trash2 />, danger: true, onSelect: (row) => setDeleting(row) },
        ]}
        bulkActions={[
          {
            key: 'bulk-concept',
            label: 'Gắn vào kho tri thức',
            onSelect: (rows) => setBulkConceptTargets(rows),
          },
        ]}
      />

      {record && <AssetRecordDialog
        key={`${record.mode}:${record.asset?._id ?? ''}`}
        record={record}
        onClose={() => setRecord(null)}
        onSaved={reload}
      />}
      <ImportDialog open={importOpen} onOpenChange={setImportOpen} onImported={reload} />
      <BulkConceptDialog
        assets={bulkConceptTargets}
        onOpenChange={(v) => !v && setBulkConceptTargets([])}
        onDone={reload}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title="Xoá tài liệu?"
        description={`Tài liệu "${deleting?.title ?? ''}" sẽ bị ẩn khỏi danh sách.`}
        onConfirm={handleDelete}
      />
      {preview && <DocumentPreviewDialog title={preview.title} filename={preview.originalName}
        mimeType={preview.mimeType} description={preview.description} endpoint={ENDPOINTS.assetItems.detail(preview._id)}
        onClose={() => setPreview(null)} />}
    </AppShell>
  );
}
