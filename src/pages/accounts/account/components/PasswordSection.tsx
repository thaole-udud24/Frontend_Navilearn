import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Circle, CircleCheck, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { changePassword } from '@/services/account/account.profile.api';
import { accountKeys } from '@/services/account/queryKeys';
import { toApiError } from '@/services/apiError';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, validateNewPassword } from './passwordRules';

function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="block text-sm">
      {label}
      <div className="relative mt-1">
        <Input
          type={visible ? 'text' : 'password'}
          value={value}
          autoComplete={autoComplete}
          className="pr-10"
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          onClick={() => setVisible((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </label>
  );
}

/** FE-STU-76 / FE-ADM-86: change the password of the signed-in account. */
export function PasswordSection() {
  const queryClient = useQueryClient();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => changePassword({ currentPassword: current, newPassword: next }),
    onSuccess: () => {
      setCurrent('');
      setNext('');
      setConfirm('');
      toast.success('Đổi mật khẩu thành công, các phiên đăng nhập khác đã bị đăng xuất');
      return queryClient.invalidateQueries({ queryKey: accountKeys.sessions });
    },
    onError: (error) => setFormError(toApiError(error).message),
  });

  const submit = () => {
    const problem = validateNewPassword(current, next, confirm);
    setFormError(problem);
    if (!problem) mutation.mutate();
  };

  const lengthOk = next.length >= PASSWORD_MIN_LENGTH && next.length <= PASSWORD_MAX_LENGTH;
  const matchOk = next.length > 0 && next === confirm;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <PasswordField label="Mật khẩu hiện tại" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PasswordField label="Mật khẩu mới" value={next} onChange={setNext} autoComplete="new-password" />
        <PasswordField label="Nhập lại mật khẩu mới" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        {formError && (
          <p role="alert" className="text-sm text-danger">
            {formError}
          </p>
        )}
        <div>
          <Button type="submit" disabled={!current || !next || !confirm || mutation.isPending}>
            {mutation.isPending && <Loader2 className="animate-spin" />}
            Đổi mật khẩu
          </Button>
        </div>
      </form>

      <aside className="h-fit rounded-card border border-border bg-card p-4 shadow-card">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Tiêu chuẩn mật khẩu
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">Kiểm tra tự động khi bạn nhập</p>
        <ul className="mt-3 space-y-2 text-sm">
          <li className={`flex items-center gap-2 ${lengthOk ? 'text-foreground' : 'text-muted-foreground'}`}>
            {lengthOk ? <CircleCheck className="h-4 w-4 shrink-0 text-success" /> : <Circle className="h-4 w-4 shrink-0" />}
            Độ dài từ {PASSWORD_MIN_LENGTH} đến {PASSWORD_MAX_LENGTH} ký tự
          </li>
          <li className="flex items-center gap-2 text-muted-foreground">
            <Circle className="h-4 w-4 shrink-0" />
            Không chứa email hoặc họ tên của bạn
          </li>
          <li className={`flex items-center gap-2 ${matchOk ? 'text-foreground' : 'text-muted-foreground'}`}>
            {matchOk ? <CircleCheck className="h-4 w-4 shrink-0 text-success" /> : <Circle className="h-4 w-4 shrink-0" />}
            Mật khẩu xác nhận trùng khớp
          </li>
        </ul>
      </aside>
    </div>
  );
}
