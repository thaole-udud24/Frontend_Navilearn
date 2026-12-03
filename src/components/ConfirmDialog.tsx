import { RecordFormDialog } from '@/components/RecordFormDialog';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  destructive?: boolean;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title = 'Xác nhận xoá',
  description = 'Hành động này không thể hoàn tác. Bạn có chắc chắn muốn xoá?',
  confirmLabel = 'Xoá',
  cancelLabel = 'Hủy',
  onConfirm,
  destructive = true,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <RecordFormDialog
      mode="action"
      size="sm"
      entityName={title}
      description={description}
      cancelLabel={cancelLabel}
      actionLabel={confirmLabel}
      actionVariant={destructive ? 'destructive' : 'default'}
      onClose={() => onOpenChange(false)}
      onSubmit={() => {
        onConfirm();
        onOpenChange(false);
      }}
    />
  );
}
