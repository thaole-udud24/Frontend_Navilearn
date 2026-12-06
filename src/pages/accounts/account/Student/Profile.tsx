import { useAuthStore } from '@/hooks/useAuth';
import { AccountPageFrame } from '../components/AccountPageFrame';
import { ProfileSection } from '../components/ProfileSection';

/** FE-STU-73/74/75: hồ sơ, thiết lập học tập và ảnh đại diện. */
export default function StudentProfilePage() {
  const english = useAuthStore((s) => s.user?.locale === 'en');
  return (
    <AccountPageFrame
      title={english ? 'Profile' : 'Hồ sơ'}
      description={english ? 'Update your personal details, profile picture, and study preferences.' : 'Xem và cập nhật thông tin cá nhân, ảnh đại diện và thiết lập học tập.'}
    >
      <ProfileSection variant="student" />
    </AccountPageFrame>
  );
}
