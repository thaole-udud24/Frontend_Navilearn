import { useState } from 'react';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';

import { Dialog, DialogBody, DialogContent, DialogHeader } from '@/components/ui/dialog';
import { ConceptSelect } from '@/components/ConceptSelect';
import { FormDialogFooter, FormDialogTitle, FormField } from '@/components/DialogForm';
import { toApiError } from '@/services/apiError';
import { copyStructure, type Concept } from '@/services/knowledge';

interface CopyStructureDialogProps {
  /** Top-level concept (subject) whose structure is copied. */
  concept: Concept | null;
  onOpenChange: (open: boolean) => void;
  onCopied: () => void;
}

function CopyForm({
  concept,
  onCopied,
  onCancel,
}: {
  concept: Concept;
  onCopied: () => void;
  onCancel: () => void;
}) {
  const [targetId, setTargetId] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      const result = await copyStructure(concept._id, undefined, targetId);
      const dropped = result.relationsDropped > 0 ? `, bỏ ${result.relationsDropped} quan hệ trỏ ra ngoài` : '';
      toast.success(`Sao chép cấu trúc thành công — ${result.nodeCount} nút, giữ ${result.relationsCopied} quan hệ${dropped}`);
      onCopied();
      onCancel();
    } catch (error) {
      toast.error(toApiError(error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <FormDialogTitle icon={Copy}>Sao chép cấu trúc mẫu</FormDialogTitle>
      </DialogHeader>
      <DialogBody className="space-y-3">
        <p className="break-words text-sm text-muted-foreground">
          Sao chép cấu trúc đang sử dụng của <strong>{concept.name}</strong> sang một môn dùng chung chưa có cấu trúc mẫu.
        </p>
        <FormField label="Môn đích" required>
          <ConceptSelect value={targetId} onChange={setTargetId} parentConcept={null} placeholder="Chọn môn dùng chung" />
        </FormField>
      </DialogBody>
      <FormDialogFooter
        onCancel={onCancel}
        submitLabel="Sao chép"
        submitting={saving}
        disabled={!targetId || targetId === concept._id}
        onSubmit={() => void submit()}
      />
    </>
  );
}

/** FE-ADM-26: copy a sample structure into a new subject. */
export function CopyStructureDialog({ concept, onOpenChange, onCopied }: CopyStructureDialogProps) {
  return (
    <Dialog open={!!concept} onOpenChange={onOpenChange}>
      <DialogContent size="md" expandable={false} className="tw-scope flex max-h-[calc(100dvh-2rem)] min-w-0 flex-col">
        {concept && <CopyForm concept={concept} onCopied={onCopied} onCancel={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
