import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { AppShell } from '@/layouts/AppShell';
import { studentMenu } from '@/config/menu.student';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { deleteMyAccount } from '@/services/account/account.profile.api';
import { toApiError } from '@/services/apiError';
import { PasswordSection } from '../components/PasswordSection';
import { ProfileSection } from '../components/ProfileSection';
import { SessionsSection } from '../components/SessionsSection';
import { StudyReminderSection } from '../components/StudyReminderSection';

const SECTION = 'rounded-card border border-border bg-card p-5 shadow-card';

/** Cài đặt tài khoản: hồ sơ, mật khẩu, phiên đăng nhập và xóa tài khoản trên một trang. */
export default function StudentAccountPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [password, setPassword] = useState('');

  const signOut = () => {
    logout();
    navigate(PATHS.login);
  };

  const deleteAccount = useMutation({
    mutationFn: deleteMyAccount,
    onSuccess: signOut,
  });

  return (
    <AppShell
      menu={studentMenu}
      title="Cài đặt tài khoản"
      breadcrumb={['Trang chủ', 'Cài đặt']}
      userName={authUser?.fullName ?? 'Sinh viên'}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={signOut}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Tabs defaultValue="account">
        <TabsList className="mb-4">
          <TabsTrigger value="account">Tài khoản</TabsTrigger>
          <TabsTrigger value="reminder">Nhắc học</TabsTrigger>
        </TabsList>

        <TabsContent value="reminder">
          <section className={SECTION}>
            <StudyReminderSection />
          </section>
        </TabsContent>

        <TabsContent value="account" className="flex flex-col gap-6">
        <section className={SECTION}>
          <h2 className="mb-4 text-lg font-semibold">Hồ sơ và thiết lập học tập</h2>
          <ProfileSection variant="student" />
        </section>
        <section className={SECTION}>
          <h2 className="mb-4 text-lg font-semibold">Đổi mật khẩu</h2>
          <PasswordSection />
        </section>
        <div className={SECTION}>
          <SessionsSection />
        </div>
        <section className="rounded-card border border-danger/30 bg-card p-5">
          <h2 className="font-semibold text-danger">Xóa tài khoản vĩnh viễn</h2>
          <p className="my-3 text-sm text-muted-foreground">
            Toàn bộ dữ liệu liên quan sẽ bị xóa và không thể khôi phục. Hãy xuất dữ liệu cần giữ trước khi
            tiếp tục.
          </p>
          <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
            Xóa tài khoản
          </Button>
        </section>
        </TabsContent>
      </Tabs>
      </div>
      <Dialog open={deleteOpen} onOpenChange={(open) => {
        if (deleteAccount.isPending) return;
        setDeleteOpen(open);
        if (!open) {
          setPassword('');
          deleteAccount.reset();
        }
      }}>
        <DialogContent size="sm" expandable={false} className="tw-scope overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Xóa tài khoản vĩnh viễn?</DialogTitle>
            <DialogDescription>Nhập lại mật khẩu để xác nhận. Dữ liệu liên quan sẽ bị xóa vĩnh viễn.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => {
            event.preventDefault();
            if (password && !deleteAccount.isPending) deleteAccount.mutate(password);
          }}>
            <label className="block text-sm">
              Mật khẩu hiện tại
              <Input
                className="mt-1"
                type="password"
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                value={password}
              />
            </label>
            {deleteAccount.isError && <p role="alert" className="text-sm text-danger">{toApiError(deleteAccount.error).message}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={deleteAccount.isPending} onClick={() => {
                setDeleteOpen(false);
                setPassword('');
                deleteAccount.reset();
              }}>Hủy</Button>
              <Button type="submit" variant="destructive" disabled={!password || deleteAccount.isPending}>
                {deleteAccount.isPending ? 'Đang xóa…' : 'Xóa vĩnh viễn'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
