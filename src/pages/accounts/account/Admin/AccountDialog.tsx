import { useState } from 'react';
import { toast } from 'sonner';
import { EmptyValue } from '@/components/DetailView';
import { FormField } from '@/components/DialogForm';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Role } from '@/constants/enums';
import { createUser, updateUser } from '@/services/account/account.admin.api';
import type { AdminUser, CreateAdminUserInput } from '@/services/account/account.admin.types';
import { toApiError } from '@/services/apiError';

export type AccountDialogSelection = { mode: 'create' } | { mode: 'view' | 'edit'; account: AdminUser };

const roleLabels: Record<Role, string> = { student: 'Sinh viên', admin: 'Quản trị viên' };
const dateLabel = (value: string | null | undefined) => value ? new Date(value).toLocaleString('vi-VN') : undefined;

export default function AccountDialog({ selection, onClose, onSaved }: {
  selection: AccountDialogSelection;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { mode } = selection;
  const account = mode === 'create' ? undefined : selection.account;
  const [form, setForm] = useState<CreateAdminUserInput>(() => ({
    fullName: account?.fullName ?? '',
    email: account?.email ?? '',
    role: account?.role ?? 'student',
    password: '',
  }));
  const [saving, setSaving] = useState(false);
  const readOnly = mode === 'view';
  const creating = mode === 'create';
  const status = account && (!account.isActive ? 'Đã khóa' : account.emailVerified ? 'Hoạt động' : 'Chưa xác minh');

  async function save() {
    if (saving || readOnly) return;
    if (!form.fullName.trim() || !form.email.trim() || (creating && !form.password)) {
      toast.error('Vui lòng nhập đủ thông tin bắt buộc');
      return;
    }
    setSaving(true);
    try {
      if (selection.mode === 'edit') {
        await updateUser(selection.account.id, { email: form.email, fullName: form.fullName, role: form.role });
      } else {
        await createUser(form);
      }
      toast.success(creating ? 'Thêm tài khoản thành công' : 'Cập nhật tài khoản thành công');
      onSaved();
    } catch (error) {
      toast.error(toApiError(error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <RecordFormDialog entityName="tài khoản" mode={mode} onClose={onClose} onSubmit={() => void save()} submitting={saving}>
      <FormField label="Họ tên" required={!readOnly}>
        <Input readOnly={readOnly} disabled={saving} value={form.fullName} placeholder={readOnly ? undefined : 'Nhập họ tên'}
          onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
      </FormField>
      <FormField label="Email" required={!readOnly}>
        <Input type="email" readOnly={readOnly} disabled={saving} value={form.email} placeholder={readOnly ? undefined : 'Nhập email'}
          onChange={(event) => setForm({ ...form, email: event.target.value })} />
      </FormField>
      <FormField label="Vai trò" required={!readOnly}>
        {readOnly ? <Input readOnly value={roleLabels[form.role]} /> : (
          <Select disabled={saving} value={form.role} onValueChange={(value) => setForm({ ...form, role: value as Role })}>
            <SelectTrigger aria-label="Vai trò"><SelectValue placeholder="Chọn vai trò" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="student">Sinh viên</SelectItem>
              <SelectItem value="admin">Quản trị viên</SelectItem>
            </SelectContent>
          </Select>
        )}
      </FormField>
      <FormField label="Mật khẩu ban đầu" required={creating}>
        <Input type="password" autoComplete="new-password" readOnly={!creating} disabled={saving} value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          placeholder={creating ? 'Nhập mật khẩu ban đầu' : 'Chỉ nhập khi tạo tài khoản'} />
      </FormField>
      {[
        { label: 'Trạng thái', value: status },
        { label: 'Ngày tạo', value: dateLabel(account?.createdAt) },
        { label: 'Đăng nhập gần nhất', value: dateLabel(account?.lastLoginAt) },
        { label: 'Thời điểm khóa', value: dateLabel(account?.lockedAt) },
        { label: 'Lý do khóa', value: account?.lockReason },
      ].map(({ label, value }) => (
        <FormField key={label} label={label}>
          <div role="textbox" aria-readonly="true" aria-label={label}
            className="min-h-10 min-w-0 break-words rounded-control border border-input bg-muted/40 px-3 py-2 text-sm">
            {value || <EmptyValue />}
          </div>
        </FormField>
      ))}
    </RecordFormDialog>
  );
}
