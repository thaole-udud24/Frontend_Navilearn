import { useState } from 'react';

import { Input } from '@/components/ui/input';
import { FormField } from '@/components/DialogForm';
import { RecordFormDialog } from '@/components/RecordFormDialog';

type SubjectInput = { name: string; description: string };

type SubjectFormRecord =
  | { mode: 'create'; subject?: never }
  | { mode: 'view' | 'edit'; subject: SubjectInput };

interface SubjectFormDialogProps {
  record: SubjectFormRecord;
  onClose: () => void;
  submitting?: boolean;
  onSubmit: (input: SubjectInput) => void;
}

export function SubjectFormDialog({ record, submitting, onClose, onSubmit }: SubjectFormDialogProps) {
  const [name, setName] = useState(record.subject?.name ?? '');
  const [description, setDescription] = useState(record.subject?.description ?? '');
  const readOnly = record.mode === 'view';

  return (
    <RecordFormDialog
      entityName="môn học chung"
      mode={record.mode}
      onClose={onClose}
      submitting={submitting}
      disabled={!name.trim()}
      onSubmit={() => onSubmit({ name: name.trim(), description: description.trim() })}
    >
      <FormField label="Tên môn học" required={!readOnly}>
        <Input
          value={name}
          maxLength={120}
          autoFocus={!readOnly}
          readOnly={readOnly}
          placeholder={readOnly ? '—' : 'Nhập tên môn học'}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      <FormField label="Mô tả">
        <textarea
          className="min-h-24 w-full rounded-control border border-input bg-card p-3 text-sm font-normal"
          maxLength={1000}
          value={description}
          readOnly={readOnly}
          placeholder={readOnly ? '—' : 'Nhập mô tả'}
          onChange={(event) => setDescription(event.target.value)}
        />
      </FormField>
    </RecordFormDialog>
  );
}
