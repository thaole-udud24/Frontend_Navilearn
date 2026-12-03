import { CircleAlert, Eye, Loader2, Pencil, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { FormDialogTitle } from '@/components/DialogForm';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  type DialogSize,
} from '@/components/ui/dialog';

export type RecordDialogMode = 'view' | 'create' | 'edit';
type DialogMode = RecordDialogMode | 'action';

const modeLabels = {
  view: { title: 'Xem chi tiết', action: 'Đóng', icon: Eye },
  create: { title: 'Thêm mới', action: 'Thêm mới', icon: Plus },
  edit: { title: 'Chỉnh sửa', action: 'Lưu lại', icon: Pencil },
  action: { title: '', action: 'Xác nhận', icon: CircleAlert },
} as const;

interface RecordFormDialogProps {
  entityName: string;
  mode: DialogMode;
  onClose: () => void;
  onSubmit?: () => void;
  submitting?: boolean;
  disabled?: boolean;
  size?: DialogSize;
  /** Adds the "mở rộng toàn màn hình" toggle next to the close (X) button — opt in for dialogs with
   * enough content that expanding helps (long forms, multi-field records), not for short ones. */
  expandable?: boolean;
  description?: string;
  actionLabel?: string;
  cancelLabel?: string;
  actionVariant?: 'default' | 'destructive';
  children?: ReactNode;
}

export function RecordFormDialog({
  entityName, mode, onClose, onSubmit, submitting = false, disabled = false, size = 'md',
  expandable = false, description,
  actionLabel, cancelLabel = 'Hủy', actionVariant = 'default', children,
}: RecordFormDialogProps) {
  const labels = modeLabels[mode];
  const view = mode === 'view';
  const canSubmit = !view && !disabled && !submitting && Boolean(onSubmit);
  const title = mode === 'action' ? entityName : `${labels.title} ${entityName}`;

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !submitting) onClose(); }}>
      <DialogContent
        size={size}
        expandable={expandable}
        showClose={!submitting && !view}
        className="tw-scope min-w-0"
        onEscapeKeyDown={(event) => { if (submitting) event.preventDefault(); }}
        onInteractOutside={(event) => { if (submitting) event.preventDefault(); }}
      >
        <DialogHeader
          className={cn(
            'text-left',
            expandable && !view ? 'pr-16' : expandable || !view ? 'pr-10' : 'pr-2',
          )}
        >
          <FormDialogTitle icon={labels.icon}>
            <span className="min-w-0 break-words leading-snug">{title}</span>
          </FormDialogTitle>
          <DialogDescription className={description ? undefined : 'sr-only'}>
            {description ?? title}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSubmit) onSubmit?.();
          }}
        >
          {children != null && (
            <DialogBody resetScrollKey={mode} className="space-y-4 overflow-x-hidden">
              {children}
            </DialogBody>
          )}
          <DialogFooter className="sm:space-x-0">
            {view ? (
              <Button type="button" onClick={onClose}>{labels.action}</Button>
            ) : (
              <>
                <Button type="button" variant="outline" disabled={submitting} onClick={onClose}>{cancelLabel}</Button>
                <Button type="submit" variant={actionVariant} disabled={!canSubmit}>
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {actionLabel ?? labels.action}
                </Button>
              </>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
