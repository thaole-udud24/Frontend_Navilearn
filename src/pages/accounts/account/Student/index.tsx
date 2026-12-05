import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database,
  FileText,
  Flame,
  ListChecks,
  Lock,
  Monitor,
  User,
  UserCog,
} from 'lucide-react';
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
const TAB_TRIGGER =
  'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm';

/** Cài đặt tài khoản: hồ sơ, mật khẩu, phiên đăng nhập và xóa tài khoản trên một trang. */
export default function StudentAccountPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.user);
  const [activeTab, setActiveTab] = useState<'profile' | 'password' | 'sessions' | 'account'>('profile');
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
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Cài đặt tài khoản</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Quản lý hồ sơ cá nhân, lịch học hàng tuần và bảo mật phiên đăng nhập của bạn.
          </p>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(tab) => setActiveTab(tab as typeof activeTab)}
        >
          <TabsList className="mb-5 inline-flex h-auto w-fit flex-wrap justify-start gap-1 rounded-full border border-border bg-muted/60 p-1">
            <TabsTrigger value="profile" className={TAB_TRIGGER}>
              <User className="h-4 w-4" />
              <span>Hồ sơ &amp; Học tập</span>
            </TabsTrigger>
            <TabsTrigger value="password" className={TAB_TRIGGER}>
              <Lock className="h-4 w-4" />
              <span>Đổi mật khẩu</span>
            </TabsTrigger>
            <TabsTrigger value="sessions" className={TAB_TRIGGER}>
              <Monitor className="h-4 w-4" />
              <span>Phiên đăng nhập</span>
            </TabsTrigger>
            <TabsTrigger value="account" className={TAB_TRIGGER}>
              <UserCog className="h-4 w-4" />
              <span>Tài khoản</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="flex flex-col gap-6">
            <ProfileSection variant="student" />
            <section className={SECTION}>
              <StudyReminderSection />
            </section>
          </TabsContent>

          <TabsContent value="password">
            <section className={SECTION}>
              <h2 className="text-lg font-bold text-foreground">Đổi mật khẩu</h2>
              <p className="mb-4 mt-1 border-b border-border/60 pb-3 text-sm text-muted-foreground">
                Từ 8 đến 64 ký tự. Không dùng mật khẩu phổ biến hoặc chứa email, họ tên của bạn.
              </p>
              <PasswordSection />
            </section>
          </TabsContent>

          <TabsContent value="sessions">
            <section className={SECTION}>
              <SessionsSection />
            </section>
          </TabsContent>

          <TabsContent value="account">
            <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_320px]">
              <section className="flex h-full flex-col justify-between rounded-card border border-danger/30 bg-danger/5 p-5">
                <div>
                  <h2 className="text-base font-bold text-danger">Xóa tài khoản vĩnh viễn</h2>
                  <p className="my-3 text-sm text-muted-foreground">
                    Toàn bộ dữ liệu liên quan sẽ bị xóa và không thể khôi phục. Hãy xuất dữ liệu cần giữ trước khi
                    tiếp tục.
                  </p>
                </div>
                <div className="flex justify-end">
                  <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                    Xóa tài khoản
                  </Button>
                </div>
              </section>

              <aside className={`${SECTION} h-full`}>
                <div className="flex items-start gap-3 border-b border-border/60 pb-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <Database className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Dữ liệu sẽ bị xóa</h3>
                    <p className="text-xs text-muted-foreground">Không thể khôi phục sau khi xác nhận</p>
                  </div>
                </div>
                <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <span>Tài liệu của tôi &amp; Bản đồ tri thức</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <ListChecks className="h-4 w-4 shrink-0 text-primary" />
                    <span>Lịch sử luyện tập, Sổ câu sai &amp; Thẻ ghi nhớ</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Flame className="h-4 w-4 shrink-0 text-primary" />
                    <span>Chuỗi ngày học &amp; Báo cáo tiến độ</span>
                  </li>
                </ul>
              </aside>
            </div>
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
