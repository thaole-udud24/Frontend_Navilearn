import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Ban, Copy, Eye, Pencil, Plus, RotateCcw, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { Button } from '@/components/ui/button';
import { AddButton } from '@/components/ui/add-button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogFooter, DialogHeader } from '@/components/ui/dialog';
import { FormDialogFooter, FormDialogTitle, FormField } from '@/components/DialogForm';
import { EmptyValue } from '@/components/DetailView';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DataTablePage, ClampLine } from '@/components/DataTablePage';
import { PromptDialog } from '@/components/PromptDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { SourceBadge } from '@/components/SourceBadge';
import { ConceptSelect } from '@/components/ConceptSelect';
import {
  createConcept,
  deactivateStructure,
  exportConcepts,
  getConcept,
  importConcepts,
  listConcepts,
  removeConcept,
  restoreStructure,
  updateConcept,
  updateConceptStatus,
} from '@/services/knowledge';
import type { Concept, ConceptRef } from '@/services/knowledge/types';
import { generateConceptDraft } from '@/services/ai-assist';
import { CopyStructureDialog } from './components/CopyStructureDialog';
import { ValidateStructureDialog } from './components/ValidateStructureDialog';
import { StructureLibrary } from './components/StructureLibrary';
import type { ConceptDraft } from '@/services/ai-assist/types';

const refId = (r: ConceptRef | string | null | undefined) => (!r ? '' : typeof r === 'string' ? r : r._id);
const refName = (r: ConceptRef | string | null | undefined) => (!r ? '' : typeof r === 'string' ? r : r.name);

/** Picks several concepts by name (tiên quyết/liên quan) — `ConceptSelect` has no multi-select mode
 * and no reusable multi-concept picker exists elsewhere in this codebase, so this just stacks one
 * `ConceptSelect` row per id with add/remove, instead of building a new combobox from scratch. */
function ConceptListPicker({
  ids,
  onChange,
  disabled,
}: {
  ids: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  if (disabled) {
    return ids.length === 0 ? (
      <EmptyValue />
    ) : (
      <div className="flex flex-col gap-2">
        {ids.map((id, i) => (
          <ConceptSelect key={i} value={id} onChange={() => {}} disabled />
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {ids.map((id, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="flex-1">
            <ConceptSelect
              value={id}
              onChange={(v) => onChange(ids.map((cur, idx) => (idx === i ? v : cur)))}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Bỏ kiến thức này"
            onClick={() => onChange(ids.filter((_, idx) => idx !== i))}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...ids, ''])}>
        <Plus className="mr-1 h-4 w-4" /> Thêm kiến thức
      </Button>
    </div>
  );
}

function CreateConceptDialog({
  open,
  onClose,
  onSaved,
  initialParent,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialParent?: Concept;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentConcept, setParentConcept] = useState(initialParent?._id ?? '');
  const [prerequisites, setPrerequisites] = useState<string[]>([]);
  const [related, setRelated] = useState<string[]>([]);

  const submit = async () => {
    if (!name.trim()) {
      toast.error('Vui lòng nhập tên kiến thức');
      return;
    }
    try {
      await createConcept({
        name: name.trim(),
        description: description.trim() || undefined,
        parentConcept: parentConcept || undefined,
        prerequisites: prerequisites.filter(Boolean),
        related: related.filter(Boolean),
      });
      toast.success('Đã tạo kiến thức mới');
      setName('');
      setDescription('');
      setParentConcept('');
      setPrerequisites([]);
      setRelated([]);
      onSaved();
      onClose();
    } catch {
      toast.error('Tạo kiến thức thất bại — kiểm tra lại kiến thức cha/tiên quyết/liên quan.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent size="md" className="tw-scope">
        <DialogHeader>
          <FormDialogTitle icon={Plus}>Thêm mới Kiến thức</FormDialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <FormField label="Tên kiến thức" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Đạo hàm" />
          </FormField>
          <FormField label="Mô tả">
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn gọn (không bắt buộc)"
            />
          </FormField>
          <FormField label="Kiến thức cha" className="text-muted-foreground">
            {initialParent ? <div className="rounded-control border border-border px-3 py-2 text-sm">{initialParent.name}</div> : <ConceptSelect
              value={parentConcept}
              onChange={setParentConcept}
              placeholder="Không bắt buộc — để trống nếu đây là kiến thức gốc (môn học)"
            />}
          </FormField>
          <FormField label="Kiến thức tiên quyết" className="text-muted-foreground">
            <ConceptListPicker ids={prerequisites} onChange={setPrerequisites} />
          </FormField>
          <FormField label="Kiến thức liên quan" className="text-muted-foreground">
            <ConceptListPicker ids={related} onChange={setRelated} />
          </FormField>
        </div>
        <FormDialogFooter onCancel={onClose} submitLabel="Thêm mới" onSubmit={submit} />
      </DialogContent>
    </Dialog>
  );
}

function EditConceptDialog({
  concept,
  onClose,
  onSaved,
}: {
  concept: Concept | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentConcept, setParentConcept] = useState('');
  const [prerequisites, setPrerequisites] = useState<string[]>([]);
  const [related, setRelated] = useState<string[]>([]);

  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!concept) return;
    let cancelled = false;
    void getConcept(concept._id).then((full) => {
      if (cancelled) return;
      setName(full.name);
      setDescription(full.description ?? '');
      setParentConcept(refId(full.parentConcept));
      setPrerequisites((full.prerequisites ?? []).map(refId));
      setRelated((full.related ?? []).map(refId));
      setLoaded(true);
    }).catch(() => {
      if (!cancelled) toast.error('Không tải được dữ liệu hiện hành của kiến thức');
    });
    return () => { cancelled = true; };
  }, [concept]);

  const submit = async () => {
    if (!concept) return;
    if (!name.trim()) {
      toast.error('Vui lòng nhập tên kiến thức');
      return;
    }
    try {
      await updateConcept(concept._id, {
        name: name.trim(),
        description: description.trim() || undefined,
        parentConcept: parentConcept || null,
        prerequisites: prerequisites.filter(Boolean),
        related: related.filter(Boolean),
      });
      toast.success('Đã cập nhật kiến thức');
      onSaved();
      onClose();
    } catch {
      toast.error('Cập nhật kiến thức thất bại — kiểm tra lại kiến thức cha/tiên quyết/liên quan.');
    }
  };

  return (
    <Dialog
      open={!!concept}
      onOpenChange={(v) => !v && onClose()}
    >
      <DialogContent size="md" className="tw-scope">
        <DialogHeader>
          <FormDialogTitle icon={Pencil}>Chỉnh sửa Kiến thức</FormDialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <FormField label="Tên kiến thức" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Đạo hàm" />
          </FormField>
          <FormField label="Mô tả">
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn gọn (không bắt buộc)"
            />
          </FormField>
          <FormField label="Kiến thức cha" className="text-muted-foreground">
            <ConceptSelect value={parentConcept} onChange={setParentConcept} placeholder="Để trống nếu là gốc" />
          </FormField>
          <FormField label="Kiến thức tiên quyết" className="text-muted-foreground">
            <ConceptListPicker ids={prerequisites} onChange={setPrerequisites} />
          </FormField>
          <FormField label="Kiến thức liên quan" className="text-muted-foreground">
            <ConceptListPicker ids={related} onChange={setRelated} />
          </FormField>
        </div>
        <FormDialogFooter onCancel={onClose} submitLabel="Lưu lại" disabled={!loaded} onSubmit={submit} />
      </DialogContent>
    </Dialog>
  );
}

/** Same field list/layout/order as CreateConceptDialog & EditConceptDialog (FormField + the same
 * input components, disabled) — so Xem chi tiết only differs from Chỉnh sửa by title and footer,
 * per the audit's "list/detail/edit must be visually consistent" requirement. Loads the full
 * record (parent/prerequisites/related aren't on the list row) instead of showing stale ids. */
function ViewConceptDialog({ concept, onClose }: { concept: Concept | null; onClose: () => void }) {
  const [detail, setDetail] = useState<Concept | null>(null);

  useEffect(() => {
    if (!concept) return;
    void getConcept(concept._id).then(setDetail);
  }, [concept]);

  return (
    <Dialog
      open={!!concept}
      onOpenChange={(v) => {
        if (!v) {
          onClose();
          setDetail(null);
        }
      }}
    >
      <DialogContent size="md" className="tw-scope">
        <DialogHeader>
          <FormDialogTitle icon={Eye}>Xem chi tiết Kiến thức</FormDialogTitle>
        </DialogHeader>
        {concept && (
          <div className="flex flex-col gap-4 py-2">
            <FormField label="Tên kiến thức">
              <Input value={concept.name} disabled readOnly />
            </FormField>
            <FormField label="Mô tả">
              {concept.description?.trim() ? (
                <Input value={concept.description} disabled readOnly />
              ) : (
                <EmptyValue />
              )}
            </FormField>
            <FormField label="Thứ tự">
              <Input value={String(concept.order)} disabled readOnly />
            </FormField>
            <FormField label="Trạng thái">
              <StatusBadge variant={concept.status === 'active' ? 'success' : 'neutral'}>
                {concept.status === 'active' ? 'Hoạt động' : 'Đã ngừng'}
              </StatusBadge>
            </FormField>
            <FormField label="Kiến thức cha" className="text-muted-foreground">
              <ConceptSelect value={refId(detail?.parentConcept)} onChange={() => {}} placeholder="Kiến thức gốc (không có cha)" disabled />
            </FormField>
            <FormField label="Kiến thức tiên quyết" className="text-muted-foreground">
              <ConceptListPicker ids={(detail?.prerequisites ?? []).map(refId)} onChange={() => {}} disabled />
            </FormField>
            <FormField label="Kiến thức liên quan" className="text-muted-foreground">
              <ConceptListPicker ids={(detail?.related ?? []).map(refId)} onChange={() => {}} disabled />
            </FormField>
            <FormField label="Tạo lúc">
              <Input value={new Date(concept.createdAt).toLocaleString('vi-VN')} disabled readOnly />
            </FormField>
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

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

  const generate = async () => {
    setGenerating(true);
    try {
      const result = await generateConceptDraft(topic);
      setDraft(result);
      if (!result.valid) toast('AI trả về không đúng định dạng — kiểm tra lại trước khi duyệt.');
    } catch {
      toast('Sinh khái niệm bằng AI thất bại.');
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
    } catch {
      toast.error('Duyệt khái niệm thất bại');
    } finally {
      setSaving(false);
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
      <DialogContent size="md" className="tw-scope">
        <DialogHeader>
          <FormDialogTitle icon={Sparkles}>Sinh Kiến thức bằng AI</FormDialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-2">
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
        </div>
        <FormDialogFooter
          onCancel={onClose}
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
  const [createOpen, setCreateOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [createParent, setCreateParent] = useState<Concept>();
  const [aiOpen, setAiOpen] = useState(false);
  const [editing, setEditing] = useState<Concept | null>(null);
  const [viewing, setViewing] = useState<Concept | null>(null);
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
      const result = mode === 'deactivate' ? await deactivateStructure(concept._id) : await restoreStructure(concept._id);
      toast.success(
        `${mode === 'deactivate' ? 'Đã ngừng sử dụng' : 'Đã khôi phục'} ${result.changedCount} nút của "${concept.name}"`,
      );
      reload();
    } catch {
      toast.error('Không thể thay đổi trạng thái cấu trúc');
    } finally {
      setTreeAction(null);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await removeConcept(deleting._id);
      toast.success(`Đã xoá kiến thức "${deleting.name}"`);
      reload();
    } catch {
      toast.error('Xoá kiến thức thất bại');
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
        const name = refName(getValue<Concept['parentConcept']>());
        return name || <EmptyValue label="Kiến thức gốc" />;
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
          {!libraryOpen && <AddButton onClick={() => setCreateOpen(true)}>Thêm mới</AddButton>}
        </div>
      </div>
      {libraryOpen ? <StructureLibrary
        revision={tableKey}
        onCreate={(parent) => { setCreateParent(parent); setCreateOpen(true); }}
        onEdit={setEditing}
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
          { key: 'create', label: 'Tạo kiến thức mới', onSelect: () => setCreateOpen(true) },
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
          { key: 'view', label: 'Xem chi tiết', icon: <Eye />, onSelect: (row) => setViewing(row) },
          { key: 'edit', label: 'Chỉnh sửa', icon: <Pencil />, onSelect: (row) => setEditing(row) },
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

      {createOpen && <CreateConceptDialog open initialParent={createParent}
        onClose={() => { setCreateOpen(false); setCreateParent(undefined); }} onSaved={reload} />}
      <GenerateConceptAiDialog open={aiOpen} onClose={() => setAiOpen(false)} onSaved={reload} />
      {editing && <EditConceptDialog key={editing._id} concept={editing} onClose={() => setEditing(null)} onSaved={reload} />}
      <ViewConceptDialog concept={viewing} onClose={() => setViewing(null)} />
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
            toast.success(`Đã nhập ${res.createdCount} kiến thức, ${res.errorCount} lỗi`);
            reload();
          } catch {
            throw new Error('JSON không hợp lệ hoặc nhập kiến thức thất bại');
          }
        }}
      />
    </AppShell>
  );
}
