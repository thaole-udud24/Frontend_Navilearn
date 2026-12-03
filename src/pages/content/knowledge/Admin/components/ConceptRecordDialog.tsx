import { useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DetailRow, FormField } from '@/components/DialogForm';
import { EmptyValue } from '@/components/DetailView';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { ConceptSelect } from '@/components/ConceptSelect';
import { StatusBadge } from '@/components/StatusBadge';
import { createConcept, getConcept, updateConcept } from '@/services/knowledge';
import { knowledgeKeys } from '@/services/knowledge/queryKeys';
import type { Concept, ConceptRef } from '@/services/knowledge/types';

export type ConceptDialogTarget =
  | { mode: 'create'; parent?: Concept }
  | { mode: 'view' | 'edit'; conceptId: string };

const conceptRefLabel = (ref: ConceptRef | string | null | undefined) =>
  typeof ref === 'string' ? ref : ref?.name ?? '';

const conceptRefId = (ref: ConceptRef | string | null | undefined) =>
  typeof ref === 'string' ? ref : ref?._id ?? '';

const names = (refs: Concept['prerequisites']) => refs?.map(conceptRefLabel).filter(Boolean).join(', ');

function ConceptListPicker({ ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void }) {
  return (
    <div className="space-y-2">
      {ids.map((id, index) => (
        <div key={index} className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <ConceptSelect value={id} onChange={(value) => onChange(ids.map((current, i) => i === index ? value : current))} />
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Bỏ kiến thức này"
            onClick={() => onChange(ids.filter((_, i) => i !== index))}>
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

export function ConceptRecordDialog({ target, onClose, onSaved }: {
  target: ConceptDialogTarget;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { mode } = target;
  const queryClient = useQueryClient();
  const parent = target.mode === 'create' ? target.parent : undefined;
  const conceptId = target.mode === 'create' ? '' : target.conceptId;
  const detail = useQuery({
    queryKey: knowledgeKeys.detail(conceptId),
    queryFn: () => getConcept(conceptId),
    enabled: !!conceptId,
    staleTime: 0,
    gcTime: 0,
  });
  const concept = detail.data;
  const waitingForRecord = !!conceptId && (!detail.isFetchedAfterMount || !concept);
  const initialValues = {
    name: concept?.name ?? '',
    description: concept?.description ?? '',
    parentId: parent?._id ?? conceptRefId(concept?.parentConcept),
    prerequisites: concept?.prerequisites?.map(conceptRefId) ?? [],
    related: concept?.related?.map(conceptRefId) ?? [],
  };
  const [draft, setDraft] = useState<typeof initialValues | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const values = draft ?? initialValues;
  const { name, description, parentId, prerequisites, related } = values;
  const edit = (patch: Partial<typeof initialValues>) => setDraft((current) => ({ ...(current ?? initialValues), ...patch }));

  async function submit() {
    if (mode === 'view' || waitingForRecord || submitting) return;
    if (!name.trim()) {
      toast.error('Vui lòng nhập tên kiến thức');
      return;
    }
    const input = {
      name: name.trim(),
      description: description.trim() || undefined,
      prerequisites: prerequisites.filter(Boolean),
      related: related.filter(Boolean),
    };
    setSubmitting(true);
    try {
      if (target.mode === 'create') {
        await createConcept({ ...input, parentConcept: parentId || undefined });
        toast.success('Đã tạo kiến thức mới');
      } else {
        await updateConcept(target.conceptId, { ...input, parentConcept: parentId || null });
        toast.success('Đã cập nhật kiến thức');
      }
      void queryClient.invalidateQueries({ queryKey: knowledgeKeys.all, refetchType: 'none' });
      onSaved();
      onClose();
    } catch {
      toast.error(`${mode === 'create' ? 'Tạo' : 'Cập nhật'} kiến thức thất bại. Kiểm tra lại kiến thức cha, tiên quyết và liên quan.`);
    } finally {
      setSubmitting(false);
    }
  }

  const active = !concept || concept.status === 'active';
  const fields: { label: string; display: ReactNode; control?: ReactNode; required?: boolean; grouped?: boolean }[] = [
    {
      label: 'Tên kiến thức', required: true, display: concept?.name,
      control: <Input value={name} onChange={(event) => edit({ name: event.target.value })} placeholder="Ví dụ: Đạo hàm" />,
    },
    {
      label: 'Mô tả', display: concept?.description?.trim() ? concept.description : <EmptyValue />,
      control: <Input value={description} onChange={(event) => edit({ description: event.target.value })}
        placeholder="Mô tả ngắn gọn (không bắt buộc)" />,
    },
    {
      label: 'Kiến thức cha', display: conceptRefLabel(parent ?? concept?.parentConcept) || <EmptyValue label="Kiến thức gốc" />,
      control: parent ? undefined : <ConceptSelect value={parentId} onChange={(parentId) => edit({ parentId })}
        placeholder="Để trống nếu là gốc" />,
    },
    {
      label: 'Kiến thức tiên quyết', display: names(concept?.prerequisites) || <EmptyValue />, grouped: true,
      control: <ConceptListPicker ids={prerequisites} onChange={(prerequisites) => edit({ prerequisites })} />,
    },
    {
      label: 'Kiến thức liên quan', display: names(concept?.related) || <EmptyValue />, grouped: true,
      control: <ConceptListPicker ids={related} onChange={(related) => edit({ related })} />,
    },
    { label: 'Thứ tự', display: concept?.order ?? 0 },
    { label: 'Trạng thái', display: <StatusBadge variant={active ? 'success' : 'neutral'}>{active ? 'Hoạt động' : 'Đã ngừng'}</StatusBadge> },
    { label: 'Tạo lúc', display: concept ? new Date(concept.createdAt).toLocaleString('vi-VN') : 'Tự ghi nhận khi tạo' },
  ];

  return (
    <RecordFormDialog entityName="kiến thức" mode={mode} onClose={onClose} onSubmit={submit}
      submitting={submitting} disabled={waitingForRecord}>
      {waitingForRecord && (detail.isError ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-danger">Không tải được dữ liệu kiến thức.</p>
          <Button type="button" variant="outline" onClick={() => void detail.refetch()}>Thử lại</Button>
        </div>
      ) : <p role="status" className="text-sm text-muted-foreground">Đang tải dữ liệu kiến thức…</p>)}
      {!waitingForRecord && <div className="grid min-w-0 grid-cols-1 gap-3 [overflow-wrap:anywhere]">
        {fields.map(({ label, display, control, required, grouped }) => {
          if (mode === 'view' || !control) {
            return <DetailRow key={label} label={label}><span className="whitespace-pre-wrap break-words">{display}</span></DetailRow>;
          }
          if (grouped) {
            return <fieldset key={label} className="min-w-0 space-y-1.5">
              <legend className="mb-1.5 text-sm font-medium">{label}</legend>
              {control}
            </fieldset>;
          }
          return <FormField key={label} label={label} required={required}>{control}</FormField>;
        })}
      </div>}
    </RecordFormDialog>
  );
}
