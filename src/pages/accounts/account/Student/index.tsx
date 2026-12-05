import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AppShell } from '@/layouts/AppShell';
import { studentMenu } from '@/config/menu.student';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { Button } from '@/components/ui/button';
import { PromptDialog } from '@/components/PromptDialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { deleteMyAccount } from '@/services/account/account.profile.api';
import { PasswordSection } from '../components/PasswordSection';
import { ProfileSection } from '../components/ProfileSection';
import { SessionsSection } from '../components/SessionsSection';
import { StudyReminderSection } from '../components/StudyReminderSection';

const SECTION = 'rounded-card border border-border bg-card p-5 shadow-card';

/** Cài đặt tài khoản: hồ sơ, mật khẩu, phiên đăng nhập và xóa tài khoản trên một trang. */
export default function StudentAccountPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const authUser = useAuthStore((s) => s.user);
  const english = authUser?.locale === 'en';
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const logout = useAuthStore((s) => s.logout);

  const signOut = () => {
    logout();
    navigate(PATHS.login);
  };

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
      <Tabs value={searchParams.get('tab') === 'reminder' ? 'reminder' : 'account'}
        onValueChange={(tab) => setSearchParams((previous) => {
          const next = new URLSearchParams(previous);
          if (tab === 'reminder') next.set('tab', tab);
          else next.delete('tab');
          return next;
        }, { replace: true })}>
        <TabsList className="mb-4">
          <TabsTrigger value="account">{english ? 'Account' : 'Tài khoản'}</TabsTrigger>
          <TabsTrigger value="reminder">{english ? 'Study reminders' : 'Nhắc học'}</TabsTrigger>
        </TabsList>

        <TabsContent value="reminder">
          <section className={SECTION}>
            <StudyReminderSection />
          </section>
        </TabsContent>

        <TabsContent value="account" className="flex flex-col gap-6">
        <section className={SECTION}>
          <h2 className="mb-4 text-lg font-semibold">{english ? 'Profile and study preferences' : 'Hồ sơ và thiết lập học tập'}</h2>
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
          <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
            Xóa tài khoản
          </Button>
        </section>
        </TabsContent>
      </Tabs>
      </div>
      <PromptDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Xóa tài khoản vĩnh viễn"
        description="Hành động này không thể hoàn tác. Nhập lại mật khẩu của bạn để xác nhận xóa vĩnh viễn tài khoản."
        label="Mật khẩu xác nhận"
        placeholder="Nhập mật khẩu hiện tại..."
        inputType="password"
        required
        requiredMessage="Vui lòng nhập mật khẩu để xác nhận."
        confirmLabel="Xóa vĩnh viễn"
        destructive
        onConfirm={async (password) => {
          try {
            await deleteMyAccount(password);
            toast.success('Đã xóa tài khoản');
            signOut();
          } catch (err) {
            throw new Error(err instanceof Error ? err.message : 'Mật khẩu không đúng hoặc không thể xóa tài khoản.');
          }
        }}
      />
    </AppShell>
  );
}
