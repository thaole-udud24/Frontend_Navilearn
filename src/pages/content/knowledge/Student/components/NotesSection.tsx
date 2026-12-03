import { useState } from 'react';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DetailRow, FormField } from '@/components/DialogForm';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import type { ConceptNote, KnowledgeNode } from '@/services/knowledge/types';
import { useConceptNotes, useStructureActions } from '../hooks/useKnowledgeStructure';

type NoteDialogTarget = { mode: 'create' } | { mode: 'view' | 'edit'; note: ConceptNote };

function NoteFormDialog({ target, submitting, onClose, onSave }: {
  target: NoteDialogTarget;
  submitting: boolean;
  onClose: () => void;
  onSave: (content: string) => void;
}) {
  const note = target.mode === 'create' ? null : target.note;
  const [content, setContent] = useState(note?.content ?? '');

  return (
    <RecordFormDialog entityName="ghi chú" mode={target.mode} onClose={onClose}
      submitting={submitting} disabled={!content.trim()} onSubmit={() => onSave(content.trim())}>
      {target.mode === 'view' ? (
        <DetailRow label="Nội dung ghi chú"><span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{content}</span></DetailRow>
      ) : (
        <FormField label="Nội dung ghi chú" required>
          <textarea className="min-h-20 w-full rounded-control border border-input bg-card p-3 text-sm"
            value={content} onChange={(event) => setContent(event.target.value)} maxLength={5000}
            placeholder="Viết ghi chú cho kiến thức này…" />
        </FormField>
      )}
      <DetailRow label="Cập nhật lúc">{note ? new Date(note.updatedAt).toLocaleString('vi-VN') : 'Tự ghi nhận khi tạo'}</DetailRow>
    </RecordFormDialog>
  );
}

/** FE-STU-28/29/30: the student's own notes on one knowledge node. */
export function NotesSection({ node }: { node: KnowledgeNode }) {
  const notes = useConceptNotes(node.id);
  const actions = useStructureActions(node.subject);
  const [form, setForm] = useState<NoteDialogTarget | null>(null);
  const [deleting, setDeleting] = useState<ConceptNote | null>(null);

  function save(content: string) {
    if (!form || form.mode === 'view') return;
    const after = { onSuccess: () => setForm(null) };
    if (form.mode === 'create') actions.addNote.mutate({ nodeId: node.id, content }, after);
    else actions.editNote.mutate({ id: form.note.id, content }, after);
  }

  return (
    <section aria-labelledby="notes-heading" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="notes-heading" className="text-sm font-semibold">Ghi chú của tôi {notes.data ? `(${notes.data.length})` : ''}</h3>
        {node.status !== 'archived' && (
          <Button size="sm" onClick={() => setForm({ mode: 'create' })}><Plus /> Thêm ghi chú</Button>
        )}
      </div>

      {notes.isLoading && <p className="text-sm text-muted-foreground">Đang tải ghi chú…</p>}
      {notes.isError && <p className="text-sm text-danger">Không tải được ghi chú.</p>}
      {notes.isSuccess && notes.data.length === 0 && (
        <p className="text-sm text-muted-foreground">Chưa có ghi chú nào.</p>
      )}

      <ul className="flex flex-col gap-2">
        {notes.data?.map((note) => (
          <li key={note.id} className="min-w-0 rounded-control border border-border p-3 text-sm">
            <p className="whitespace-pre-wrap break-words">{note.content}</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{new Date(note.updatedAt).toLocaleString('vi-VN')}</span>
              <span className="flex gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label="Xem chi tiết ghi chú"
                  onClick={() => setForm({ mode: 'view', note })}><Eye /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Sửa ghi chú"
                  onClick={() => setForm({ mode: 'edit', note })}><Pencil /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Xóa ghi chú"
                  className="text-danger hover:bg-danger/10" onClick={() => setDeleting(note)}><Trash2 /></Button>
              </span>
            </div>
          </li>
        ))}
      </ul>

      {form && <NoteFormDialog target={form} submitting={actions.addNote.isPending || actions.editNote.isPending}
        onClose={() => setForm(null)} onSave={save} />}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xóa ghi chú?"
        description="Ghi chú này sẽ bị xóa và không thể khôi phục."
        confirmLabel="Xóa ghi chú"
        onConfirm={() => deleting && actions.removeNote.mutate(deleting.id)}
      />
    </section>
  );
}
