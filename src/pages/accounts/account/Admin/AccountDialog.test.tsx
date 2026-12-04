import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createUser, updateUser } from '@/services/account/account.admin.api';
import type { AdminUser } from '@/services/account/account.admin.types';
import AccountDialog, { type AccountDialogSelection } from './AccountDialog';

vi.mock('@/services/account/account.admin.api', () => ({ createUser: vi.fn(), updateUser: vi.fn() }));

const account: AdminUser = {
  id: 'fixture-account',
  email: 'student@example.test',
  fullName: 'Sinh viên kiểm thử',
  role: 'student',
  isActive: false,
  emailVerified: true,
  lockReason: 'Đang xác minh thông tin',
  lockedAt: '2026-01-02T10:00:00Z',
  lastLoginAt: '2026-01-01T10:00:00Z',
  createdAt: '2026-01-01T09:00:00Z',
};

function open(selection: AccountDialogSelection) {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  const result = render(<AccountDialog selection={selection} onClose={onClose} onSaved={onSaved} />);
  const dialog = screen.getByRole('dialog');
  return { ...result, dialog, onClose, onSaved, controls: within(dialog) };
}

describe('account record dialog', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(createUser).mockResolvedValue(account);
    vi.mocked(updateUser).mockResolvedValue(account);
  });
  afterEach(cleanup);

  it('keeps the full field order and mode-specific title and footer', () => {
    const modes = [
      { selection: { mode: 'view', account }, title: 'Xem chi tiết tài khoản', buttons: ['Đóng'] },
      { selection: { mode: 'create' }, title: 'Thêm mới tài khoản', buttons: ['Hủy', 'Thêm mới'] },
      { selection: { mode: 'edit', account }, title: 'Chỉnh sửa tài khoản', buttons: ['Hủy', 'Lưu lại'] },
    ] satisfies { selection: AccountDialogSelection; title: string; buttons: string[] }[];

    for (const { selection, title, buttons } of modes) {
      const { dialog, controls, onClose, unmount } = open(selection);
      expect(controls.getByRole('heading', { name: title })).toBeTruthy();
      expect(Array.from(dialog.querySelectorAll('label > span:first-child'), (label) =>
        label.textContent?.replace(/^\*\s*/, ''),
      )).toEqual([
        'Họ tên', 'Email', 'Vai trò', 'Mật khẩu ban đầu', 'Trạng thái', 'Ngày tạo',
        'Đăng nhập gần nhất', 'Thời điểm khóa', 'Lý do khóa',
      ]);
      expect(Array.from(dialog.querySelectorAll('form button:not([role=combobox])'), (button) => button.textContent))
        .toEqual(buttons);
      const password = controls.getByLabelText(/Mật khẩu ban đầu/);
      expect(password).toHaveProperty('value', '');
      expect(password).toHaveProperty('readOnly', selection.mode !== 'create');
      const name = controls.getByLabelText(/Họ tên/);
      expect(name).toHaveProperty('value', selection.mode === 'create' ? '' : account.fullName);
      expect(name).toHaveProperty('readOnly', selection.mode === 'view');
      expect(controls.getByRole('textbox', { name: 'Lý do khóa' }).textContent)
        .toBe(selection.mode === 'create' ? 'Chưa có' : account.lockReason);
      fireEvent.click(controls.getAllByRole('button', { name: buttons[0] })[0]);
      expect(onClose).toHaveBeenCalledOnce();
      unmount();
    }
  });

  it('submits changes for the viewed record using only the existing edit fields', async () => {
    const { controls, onSaved } = open({ mode: 'edit', account });
    fireEvent.change(controls.getByLabelText(/Họ tên/), { target: { value: 'Sinh viên đã cập nhật' } });
    fireEvent.click(controls.getByRole('button', { name: 'Lưu lại' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(updateUser).toHaveBeenCalledWith(account.id, {
      fullName: 'Sinh viên đã cập nhật', email: account.email, role: account.role,
    });
    expect(createUser).not.toHaveBeenCalled();
  });

  it('requires the initial password before creating an account', async () => {
    const { controls, onSaved } = open({ mode: 'create' });
    fireEvent.change(controls.getByLabelText(/Họ tên/), { target: { value: account.fullName } });
    fireEvent.change(controls.getByLabelText(/Email/), { target: { value: account.email } });
    fireEvent.click(controls.getByRole('button', { name: 'Thêm mới' }));
    expect(createUser).not.toHaveBeenCalled();

    fireEvent.change(controls.getByLabelText(/Mật khẩu ban đầu/), { target: { value: 'FixturePassword!3488' } });
    fireEvent.click(controls.getByRole('button', { name: 'Thêm mới' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(createUser).toHaveBeenCalledWith({
      fullName: account.fullName, email: account.email, role: 'student', password: 'FixturePassword!3488',
    });
  });
});
