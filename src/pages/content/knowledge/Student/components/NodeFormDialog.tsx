import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { DetailRow, FormField } from '@/components/DialogForm';
import { EmptyValue } from '@/components/DetailView';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import type { KnowledgeNode } from '@/services/knowledge/types';
import { CHILD_LEVEL, LEVEL_LABEL } from '../treeUtils';

export interface NodeFormValues {
  name: string;
  description: string;
  examFocus: boolean;
}

export type NodeFormTarget =
  | { mode: 'create'; parent: KnowledgeNode | null }
  | { mode: 'view'; node: KnowledgeNode }
  | { mode: 'edit'; node: KnowledgeNode };

/** FE-STU-24/25/27: identical fields for adding, inspecting and editing nodes. */
export function NodeFormDialog({ target, nodes, submitting, onSubmit, onClose }: {
  target: NodeFormTarget;
  nodes: KnowledgeNode[];
  submitting?: boolean;
  onSubmit: (values: NodeFormValues) => void;
  onClose: () => void;
}) {
  const { mode } = target;
  const node = target.mode === 'create' ? null : target.node;
  const parent = target.mode === 'create' ? target.parent : nodes.find((item) => item.id === target.node.parentNode);
  const level = node?.level ?? (parent ? CHILD_LEVEL[parent.level] : 'chapter');
  const label = level ? LEVEL_LABEL[level].toLowerCase() : 'nút kiến thức';
  const [name, setName] = useState(node?.name ?? '');
  const [description, setDescription] = useState(node?.description ?? '');
  const [examFocus, setExamFocus] = useState(node?.examFocus ?? false);

  const editableFields = [
    {
      label: `Tên ${label}`, required: true, display: name,
      control: <Input value={name} maxLength={200} autoFocus placeholder={`Nhập tên ${label}`} onChange={(event) => setName(event.target.value)} />,
    },
    {
      label: 'Mô tả', display: description.trim() ? description : <EmptyValue />,
      control: <textarea className="min-h-24 rounded-control border border-input bg-card p-3 text-sm font-normal"
        maxLength={2000} value={description} placeholder="Nhập mô tả" onChange={(event) => setDescription(event.target.value)} />,
    },
    {
      label: 'Trọng tâm kỳ thi', display: examFocus ? 'Có' : 'Không',
      control: <Checkbox checked={examFocus} onCheckedChange={(checked) => setExamFocus(checked === true)} />,
    },
  ];

  const prerequisiteNames = node?.prerequisites.map((id) => nodes.find((item) => item.id === id)?.name ?? id);

  return (
    <RecordFormDialog entityName={label} mode={mode} onClose={onClose}
      submitting={submitting} disabled={!name.trim()}
      onSubmit={() => onSubmit({ name: name.trim(), description: description.trim(), examFocus })}>
      <div className="grid min-w-0 grid-cols-1 gap-3 [overflow-wrap:anywhere]">
        {editableFields.map((field) => mode === 'view'
          ? <DetailRow key={field.label} label={field.label}>
            <span className="whitespace-pre-wrap break-words">{field.display}</span>
          </DetailRow>
          : <FormField key={field.label} label={field.label} required={field.required}>{field.control}</FormField>)}
        <DetailRow label="Nút cha"><span className="break-words">{parent?.name || <EmptyValue label="Kiến thức gốc" />}</span></DetailRow>
        <DetailRow label="Quan hệ tiên quyết"><span className="break-words">{prerequisiteNames?.join(', ') || <EmptyValue />}</span></DetailRow>
        <DetailRow label="Trạng thái">{node?.status === 'archived' ? 'Đã ngừng sử dụng' : 'Hoạt động'}</DetailRow>
      </div>
    </RecordFormDialog>
  );
}
