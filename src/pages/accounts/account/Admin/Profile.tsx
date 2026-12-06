import { useAuthStore } from '@/hooks/useAuth';
import { AppearanceSection } from '../components/AppearanceSection';
import { ProfileSection } from '../components/ProfileSection';

/** FE-ADM-85: trang hồ sơ cá nhân của quản trị viên.
 *  Card 1 — Avatar + form thông tin.
 *  Card 2 — Giao diện sáng/tối.
 *  Trang được mount bên trong AdminAppShellLayout (router đã wrap AppShell). */
export default function AdminProfilePage() {
  const english = useAuthStore((s) => s.user?.locale === 'en');
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      {/* Tiêu đề trang */}
      <div>
        <h1 className="text-xl font-bold text-foreground">{english ? 'Administrator profile' : 'Hồ sơ quản trị viên'}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {english ? 'Update your profile picture, menu language, and time zone.' : 'Cập nhật ảnh đại diện, ngôn ngữ menu và múi giờ.'}
        </p>
      </div>

      {/* Card 1 — Hồ sơ */}
      <section className="rounded-card border border-border bg-card p-6 shadow-card">
        <ProfileSection variant="admin" />
      </section>

      {/* Card 2 — Giao diện */}
      <section className="rounded-card border border-border bg-card p-6 shadow-card">
        <AppearanceSection />
      </section>
    </div>
  );
}
