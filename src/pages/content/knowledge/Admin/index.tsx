import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Ban, Copy, Eye, Pencil, RotateCcw, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { Button } from '@/components/ui/button';
import { AddButton } from '@/components/ui/add-button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogBody, DialogContent, DialogHeader } from '@/components/ui/dialog';
import { FormDialogFooter, FormDialogTitle } from '@/components/DialogForm';
import { EmptyValue } from '@/components/DetailView';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { describeApiError, toApiError } from '@/services/apiError';
import { DataTablePage, ClampLine } from '@/components/DataTablePage';
import { PromptDialog } from '@/components/PromptDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { SourceBadge } from '@/components/SourceBadge';
import {
  createConcept,
  deactivateStructure,
  exportConcepts,
  importConcepts,
  listConcepts,
  removeConcept,
  restoreStructure,
  updateConceptStatus,
} from '@/services/knowledge';
import type { Concept } from '@/services/knowledge/types';
import { generateConceptDraft } from '@/services/ai-assist';
import { CopyStructureDialog } from './components/CopyStructureDialog';
import { ConceptRecordDialog, type ConceptDialogTarget } from './components/ConceptRecordDialog';
import { ValidateStructureDialog } from './components/ValidateStructureDialog';
import { StructureLibrary } from './components/StructureLibrary';
import type { ConceptDraft } from '@/services/ai-assist/types';

function GenerateConceptAiDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [topic, setTopic] = useState('');
  const [draft, setDraft] = useState<ConceptDraft | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setTopic('');
    setDraft(null);
  };
  const close = () => {
    reset();
    onClose();
  };

  const generate = async () => {
    setGenerating(true);
    try {
      const result = await generateConceptDraft(topic);
      setDraft(result);
      if (!result.valid) toast('AI trả về không đúng định dạng — kiểm tra lại trước khi duyệt.');
    } catch {
      toast.error('Dịch vụ AI tạm thời không khả dụng, vui lòng thử lại sau');
    } finally {
      setGenerating(false);
    }
  };

  const approve = async () => {
    if (!draft) return;
    if (!draft.name.trim()) {
      toast.error('Vui lòng nhập tên kiến thức');
      return;
    }
    setSaving(true);
    try {
      await createConcept({
        name: draft.name.trim(),
        description: draft.description.trim() || undefined,
        source: 'ai',
      });
      toast.success('Đã duyệt khái niệm AI sinh vào kho tri thức');
      onSaved();
      onClose();
      reset();
    } catch (err) {
      toast.error(describeApiError(err, 'Duyệt khái niệm thất bại'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => !v && close()}
    >
      <DialogContent size="md" expandable={false} className="tw-scope flex max-h-[calc(100dvh-2rem)] min-w-0 flex-col">
        <DialogHeader>
          <FormDialogTitle icon={Sparkles}>Sinh Kiến thức bằng AI</FormDialogTitle>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-3 py-2">
          <Input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Chủ đề (vd: Giải tích, Ngữ pháp tiếng Anh…)"
          />
          <Button type="button" variant="outline" onClick={generate} disabled={!topic || generating}>
            {generating ? 'Đang sinh…' : draft ? 'Sinh lại' : 'Sinh khái niệm'}
          </Button>

          {draft && (
            <div className="flex flex-col gap-2 rounded-control border border-border bg-muted/40 p-3">
              {!draft.valid && (
                <p className="text-xs font-medium text-warning">
                  AI trả về không đúng định dạng — kiểm tra lại trước khi duyệt.
                </p>
              )}
              <Input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Tên kiến thức"
              />
              <Input
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Mô tả"
              />
            </div>
          )}
        </DialogBody>
        <FormDialogFooter
          onCancel={close}
          submitLabel="Duyệt vào kho tri thức"
          onSubmit={approve}
          disabled={!draft}
          submitting={saving}
        />
      </DialogContent>
    </Dialog>
  );
}

export default function AdminKnowledgeItemsPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [tableKey, setTableKey] = useState(0);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [conceptDialog, setConceptDialog] = useState<ConceptDialogTarget | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [deleting, setDeleting] = useState<Concept | null>(null);
  const [copying, setCopying] = useState<Concept | null>(null);
  const [validating, setValidating] = useState<Concept | null>(null);
  const [treeAction, setTreeAction] = useState<{ concept: Concept; mode: 'deactivate' | 'restore' } | null>(null);
  const reload = () => setTableKey((k) => k + 1);

  // Sample-structure tools only make sense on a top-level concept (a subject).
  const isSubject = (row: Concept) => !row.parentConcept;

  const handleTreeAction = async () => {
    if (!treeAction) return;
    const { concept, mode } = treeAction;
    try {
      mode === 'deactivate' ? await deactivateStructure(concept._id) : await restoreStructure(concept._id);
      toast.success(
        `${mode === 'deactivate' ? 'Đã ngừng sử dụng' : 'Đã khôi phục'} cấu trúc ${concept.name}`,
      );
      reload();
    } catch (err) {
      toast.error(describeApiError(err, 'Không thể thay đổi trạng thái cấu trúc'));
    } finally {
      setTreeAction(null);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await removeConcept(deleting._id);
      toast.success('Xóa kiến thức thành công');
      reload();
    } catch (err) {
      const apiErr = toApiError(err);
      toast.error(describeApiError(err, 'Xóa kiến thức thất bại'), {
        description: apiErr.code === 'CONCEPT_IN_USE' ? 'Còn kiến thức khác đang tham chiếu tới mục này' : undefined,
      });
    } finally {
      setDeleting(null);
    }
  };

  const columns: ColumnDef<Concept>[] = [
    { accessorKey: 'name', header: 'Tên kiến thức', meta: { enableColumnSearch: true } },
    {
      accessorKey: 'description',
      header: 'Mô tả',
      cell: ({ getValue }) => {
        const v = getValue<string>();
        return v?.trim() ? <ClampLine text={v} /> : <EmptyValue />;
      },
    },
    { accessorKey: 'order', header: 'Thứ tự' },
    {
      accessorKey: 'parentConcept',
      header: 'Kiến thức cha',
      cell: ({ getValue }) => {
        const parent = getValue<Concept['parentConcept']>();
        const name = typeof parent === 'string' ? parent : parent?.name;
        return name?.trim() ? name : <EmptyValue label="Kiến thức gốc" />;
      },
    },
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
      cell: ({ getValue }) => <SourceBadge source={getValue<Concept['source']>()} />,
    },
  ];

  return (
    <AppShell
      menu={adminMenu}
      title="Kho tri thức"
      breadcrumb={['Trang chủ', 'Quản trị nội dung', 'Kho tri thức']}
      userName={user?.fullName ?? ''}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-foreground">Kho tri thức</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setLibraryOpen((current) => !current)}>
            {libraryOpen ? 'Danh sách kiến thức' : 'Thư viện cấu trúc mẫu'}
          </Button>
          {!libraryOpen && <AddButton onClick={() => setConceptDialog({ mode: 'create' })}>Thêm mới</AddButton>}
        </div>
      </div>
      {libraryOpen ? <StructureLibrary
        revision={tableKey}
        onCreate={(parent) => setConceptDialog({ mode: 'create', parent })}
        onView={(concept) => setConceptDialog({ mode: 'view', conceptId: concept._id })}
        onEdit={(concept) => setConceptDialog({ mode: 'edit', conceptId: concept._id })}
        onValidate={setValidating}
        onCopy={setCopying}
        onStatus={(root) => setTreeAction({ concept: root, mode: root.status === 'active' ? 'deactivate' : 'restore' })}
        onReload={reload}
      /> : <DataTablePage<Concept>
        key={tableKey}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm theo tên kiến thức…"
        emptyLabel="Chưa có kiến thức nào"
        fetcher={async ({ page, pageSize, search }) => {
          const res = await listConcepts({ page, limit: pageSize });
          const filtered = search
            ? res.data.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
            : res.data;
          return { data: filtered, total: res.meta?.total ?? filtered.length };
        }}
        toolbarActions={[
          { key: 'create', label: 'Tạo kiến thức mới', onSelect: () => setConceptDialog({ mode: 'create' }) },
          { key: 'ai-generate', label: 'Sinh khái niệm bằng AI', onSelect: () => setAiOpen(true) },
          {
            key: 'export',
            label: 'Xuất kho tri thức',
            onSelect: async () => {
              const items = await exportConcepts();
              const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'kho-tri-thuc.json';
              a.click();
              URL.revokeObjectURL(url);
            },
          },
          {
            key: 'import',
            label: 'Nhập kiến thức (dán JSON)',
            onSelect: () => setImportOpen(true),
          },
        ]}
        rowActions={[
          { key: 'view', label: 'Xem chi tiết', icon: <Eye />, onSelect: (row) => setConceptDialog({ mode: 'view', conceptId: row._id }) },
          { key: 'edit', label: 'Chỉnh sửa', icon: <Pencil />, onSelect: (row) => setConceptDialog({ mode: 'edit', conceptId: row._id }) },
          {
            key: 'validate-structure',
            label: 'Kiểm tra cấu trúc',
            icon: <ShieldCheck />,
            hidden: (row) => !isSubject(row),
            onSelect: (row) => setValidating(row),
          },
          {
            key: 'copy-structure',
            label: 'Sao chép cấu trúc',
            icon: <Copy />,
            hidden: (row) => !isSubject(row),
            onSelect: (row) => setCopying(row),
          },
          {
            key: 'deactivate-structure',
            label: 'Ngừng sử dụng cả cấu trúc',
            icon: <Ban />,
            danger: true,
            hidden: (row) => !isSubject(row) || row.status === 'archived',
            onSelect: (row) => setTreeAction({ concept: row, mode: 'deactivate' }),
          },
          {
            key: 'restore-structure',
            label: 'Khôi phục cả cấu trúc',
            icon: <RotateCcw />,
            hidden: (row) => !isSubject(row) || row.status === 'active',
            onSelect: (row) => setTreeAction({ concept: row, mode: 'restore' }),
          },
          {
            key: 'archive',
            label: 'Ngừng sử dụng',
            icon: <Ban />,
            danger: true,
            hidden: (row) => row.status === 'archived',
            onSelect: async (row) => {
              await updateConceptStatus(row._id, 'archived');
              toast('Đã ngừng sử dụng');
              reload();
            },
          },
          {
            key: 'restore',
            label: 'Khôi phục',
            icon: <RotateCcw />,
            hidden: (row) => row.status === 'active',
            onSelect: async (row) => {
              await updateConceptStatus(row._id, 'active');
              toast('Đã khôi phục');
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
      />}

      {conceptDialog && <ConceptRecordDialog
        key={conceptDialog.mode === 'create' ? 'create' : `${conceptDialog.mode}-${conceptDialog.conceptId}`}
        target={conceptDialog} onClose={() => setConceptDialog(null)} onSaved={reload} />}
      <GenerateConceptAiDialog open={aiOpen} onClose={() => setAiOpen(false)} onSaved={reload} />
      <CopyStructureDialog concept={copying} onOpenChange={(open) => !open && setCopying(null)} onCopied={reload} />
      <ValidateStructureDialog concept={validating} onOpenChange={(open) => !open && setValidating(null)} />
      <ConfirmDialog
        open={!!treeAction}
        onOpenChange={(v) => !v && setTreeAction(null)}
        title={treeAction?.mode === 'deactivate' ? 'Ngừng sử dụng cả cấu trúc?' : 'Khôi phục cả cấu trúc?'}
        description={
          treeAction?.mode === 'deactivate'
            ? `Môn "${treeAction.concept.name}" cùng mọi chương, chủ đề, khái niệm bên dưới sẽ ngừng sử dụng và sinh viên không còn thấy hay áp dụng được.`
            : `Môn "${treeAction?.concept.name ?? ''}" cùng mọi nút bên dưới sẽ được sử dụng trở lại.`
        }
        confirmLabel={treeAction?.mode === 'deactivate' ? 'Ngừng sử dụng' : 'Khôi phục'}
        destructive={treeAction?.mode === 'deactivate'}
        onConfirm={() => void handleTreeAction()}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title="Xoá kiến thức?"
        description={`Kiến thức "${deleting?.name ?? ''}" sẽ bị xoá khỏi kho tri thức.`}
        onConfirm={handleDelete}
      />
      <PromptDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Nhập kiến thức (JSON)"
        description="Dán danh sách kiến thức dạng JSON (mảng object name, description, order...)."
        label="Dữ liệu JSON"
        placeholder='[{"name": "...", "order": 1}]'
        multiline
        rows={6}
        required
        confirmLabel="Nhập kiến thức"
        onConfirm={async (raw) => {
          try {
            const items = JSON.parse(raw);
            const res = await importConcepts(items);
            toast.success(`Nhập thành công ${res.createdCount} kiến thức${res.errorCount ? `, ${res.errorCount} dòng lỗi` : ''}`);
            reload();
          } catch {
            throw new Error('JSON không hợp lệ hoặc nhập kiến thức thất bại');
          }
        }}
      />
    </AppShell>
  );
}
