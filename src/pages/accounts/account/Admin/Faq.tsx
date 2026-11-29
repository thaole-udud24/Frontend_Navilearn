import { Link } from 'react-router-dom';
import { PATHS } from '@/routes/paths';
import { AccountPageFrame } from '../components/AccountPageFrame';

const questions = [
  {
    title: 'Làm sao để khóa hoặc mở khóa tài khoản?',
    answer: 'Mở danh sách tài khoản, tìm người dùng theo email, rồi chọn Khóa hoặc Mở khóa trong menu thao tác.',
    path: PATHS.admin.accountItems,
    action: 'Mở danh sách tài khoản',
  },
  {
    title: 'Làm sao để tra cứu quyền của một tài khoản?',
    answer: 'Trong trang Vai trò, mở Quyền hiệu lực và chọn tài khoản bạn muốn kiểm tra.',
    path: PATHS.admin.rbacItems,
    action: 'Mở trang Vai trò',
  },
  {
    title: 'Làm sao để đổi mật khẩu quản trị?',
    answer: 'Mở trang Đổi mật khẩu và nhập mật khẩu hiện tại cùng mật khẩu mới.',
    path: PATHS.admin.changePassword,
    action: 'Mở trang Đổi mật khẩu',
  },
];

export default function AdminFaqPage() {
  return (
    <AccountPageFrame title="Hướng dẫn và câu hỏi thường gặp" description="Tra cứu các thao tác quản trị NaviLearn.">
      <div className="space-y-3">
        {questions.map(({ title, answer, path, action }) => (
          <details key={title} className="rounded-control border border-border p-4">
            <summary className="cursor-pointer font-medium">{title}</summary>
            <p className="my-3 text-muted-foreground">{answer}</p>
            <Link className="font-medium text-primary underline" to={path}>{action}</Link>
          </details>
        ))}
      </div>
    </AccountPageFrame>
  );
}
