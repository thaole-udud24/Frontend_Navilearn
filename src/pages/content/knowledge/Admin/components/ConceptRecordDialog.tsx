import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { describeApiError } from '@/services/apiError';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DetailFieldValue, FormField } from '@/components/DialogForm';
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

function ConceptListPicker({ ids, onChange, placeholder }: { ids: string[]; onChange: (ids: string[]) => void; placeholder?: string }) {
  return (
    <div className="space-y-2">
      {ids.map((id, index) => (
        <div key={index} className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <ConceptSelect value={id} onChange={(value) => onChange(ids.map((current, i) => i === index ? value : current))} placeholder={placeholder} />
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
      toast.error('Tên kiến thức không được để trống');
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
        toast.success('Thêm kiến thức thành công');
      } else {
        await updateConcept(target.conceptId, { ...input, parentConcept: parentId || null });
        toast.success('Cập nhật kiến thức thành công');
      }
      void queryClient.invalidateQueries({ queryKey: knowledgeKeys.all, refetchType: 'none' });
      onSaved();
      onClose();
    } catch (err) {
      toast.error(describeApiError(err, `${mode === 'create' ? 'Thêm' : 'Cập nhật'} kiến thức thất bại`));
    } finally {
      setSubmitting(false);
    }
  }

  const active = !concept || concept.status === 'active';
  const readOnly = mode === 'view';

  return (
    <RecordFormDialog entityName="kiến thức" mode={mode} onClose={onClose} onSubmit={submit}
      submitting={submitting} disabled={waitingForRecord}>
      {waitingForRecord && (detail.isError ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-danger">Không tải được dữ liệu kiến thức.</p>
          <Button type="button" variant="outline" onClick={() => void detail.refetch()}>Thử lại</Button>
        </div>
      ) : <p role="status" className="text-sm text-muted-foreground">Đang tải dữ liệu kiến thức…</p>)}
      {!waitingForRecord && <div className="grid min-w-0 grid-cols-1 gap-3">
        <FormField label="Tên kiến thức" required={!readOnly}>
          {readOnly ? <DetailFieldValue>{name}</DetailFieldValue> : (
            <Input value={name} onChange={(event) => edit({ name: event.target.value })} placeholder="Nhập tên kiến thức" />
          )}
        </FormField>

        <FormField label="Mô tả">
          {readOnly ? <DetailFieldValue>{description}</DetailFieldValue> : (
            <Input value={description} onChange={(event) => edit({ description: event.target.value })}
              placeholder="Nhập mô tả" />
          )}
        </FormField>

        <FormField label="Kiến thức cha">
          {readOnly || parent ? (
            <DetailFieldValue>{conceptRefLabel(parent ?? concept?.parentConcept)}</DetailFieldValue>
          ) : (
            <ConceptSelect value={parentId} onChange={(parentId) => edit({ parentId })} placeholder="Chọn kiến thức cha" />
          )}
        </FormField>

        <FormField label="Kiến thức tiên quyết">
          {readOnly ? <DetailFieldValue>{names(concept?.prerequisites)}</DetailFieldValue> : (
            <ConceptListPicker ids={prerequisites} onChange={(prerequisites) => edit({ prerequisites })} placeholder="Chọn kiến thức tiên quyết" />
          )}
        </FormField>

        <FormField label="Kiến thức liên quan">
          {readOnly ? <DetailFieldValue>{names(concept?.related)}</DetailFieldValue> : (
            <ConceptListPicker ids={related} onChange={(related) => edit({ related })} placeholder="Chọn kiến thức liên quan" />
          )}
        </FormField>

        <FormField label="Thứ tự"><DetailFieldValue>{concept ? (concept.order ?? 0) : ''}</DetailFieldValue></FormField>
        <FormField label="Trạng thái">
          <DetailFieldValue>
            {concept ? (
              <StatusBadge variant={active ? 'success' : 'neutral'}>{active ? 'Hoạt động' : 'Đã ngừng'}</StatusBadge>
            ) : ''}
          </DetailFieldValue>
        </FormField>
        <FormField label="Tạo lúc">
          <DetailFieldValue>{concept ? new Date(concept.createdAt).toLocaleString('vi-VN') : ''}</DetailFieldValue>
        </FormField>
      </div>}
    </RecordFormDialog>
  );
}
