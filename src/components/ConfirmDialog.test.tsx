import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

afterEach(cleanup);

it('uses the shared dialog frame while keeping confirm and cancel actions distinct', () => {
  const onConfirm = vi.fn();
  const onOpenChange = vi.fn();
  const { unmount } = render(
    <ConfirmDialog open title="Khôi phục bản sao lưu" description="Dữ liệu đang dùng sẽ không bị ghi đè."
      confirmLabel="Khôi phục" destructive={false} onConfirm={onConfirm} onOpenChange={onOpenChange} />,
  );
  expect(screen.getByRole('heading', { name: 'Khôi phục bản sao lưu' })).toBeTruthy();
  expect(screen.getByText('Dữ liệu đang dùng sẽ không bị ghi đè.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(onConfirm).not.toHaveBeenCalled();
  unmount();

  render(
    <ConfirmDialog open title="Xóa báo cáo đã lưu" confirmLabel="Xóa" onConfirm={onConfirm} onOpenChange={onOpenChange} />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Xóa' }));
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(onOpenChange).toHaveBeenCalledTimes(2);
});
