import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { DialogSize } from '@/components/ui/dialog';

export type EntityDialogMode = 'view' | 'create' | 'edit';

const MODE_TITLE: Record<EntityDialogMode, string> = {
  view: 'Xem chi tiết',
  create: 'Thêm mới',
  edit: 'Chỉnh sửa',
};

export function EntityDialog({
  open,
  onClose,
  mode,
  entityName,
  children,
  onSubmit,
  submitting = false,
  submitDisabled = false,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  mode: EntityDialogMode;
  entityName: string;
  children: ReactNode;
  onSubmit?: () => void;
  submitting?: boolean;
  submitDisabled?: boolean;
  size?: DialogSize;
}) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent size={size} className="tw-scope">
        <DialogHeader>
          <DialogTitle>
            {MODE_TITLE[mode]} {entityName}
          </DialogTitle>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto py-1">{children}</div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {mode === 'view' ? 'Đóng' : 'Hủy'}
          </Button>
          {mode !== 'view' && (
            <Button type="button" onClick={onSubmit} disabled={submitting || submitDisabled}>
              {mode === 'create' ? 'Thêm mới' : 'Lưu lại'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
