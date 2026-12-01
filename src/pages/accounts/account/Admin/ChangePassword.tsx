import { AccountPageFrame } from '../components/AccountPageFrame';
import { PasswordSection } from '../components/PasswordSection';
import { SessionsSection } from '../components/SessionsSection';

/** FE-ADM-86: đổi mật khẩu của quản trị viên. */
export default function AdminChangePasswordPage() {
  return (
    <AccountPageFrame title="Đổi mật khẩu" description="Đặt mật khẩu mới cho tài khoản quản trị.">
      <div className="space-y-8">
        <PasswordSection />
        <SessionsSection />
      </div>
    </AccountPageFrame>
  );
}
