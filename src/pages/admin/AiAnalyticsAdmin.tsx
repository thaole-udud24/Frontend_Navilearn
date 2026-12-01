import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AppShell } from '@/layouts/AppShell';
import { adminMenu } from '@/config/menu.admin';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { getAiHelpDistribution, getAiUsageReport } from '@/services/ai-config';

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const today = isoDay(new Date());
const firstDay = isoDay(new Date(Date.now() - 29 * 86400000));
const number = (value: number) => value.toLocaleString('vi-VN');
const levelNames = ['Không hỗ trợ', 'Gợi ý câu hỏi', 'Hỏi đáp', 'Nhận xét tự luận', 'Mức 4'];

export default function AiAnalyticsAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const [from, setFrom] = useState(firstDay);
  const [to, setTo] = useState(today);
  const [range, setRange] = useState({ from: firstDay, to: today });
  const span = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  const rangeError = !from || !to || !Number.isFinite(span) || span < 0 || span >= 120 * 86400000;
  const usage = useQuery({ queryKey: ['ai-usage', range], queryFn: () => getAiUsageReport(range.from, range.to) });
  const help = useQuery({ queryKey: ['ai-help-distribution', range], queryFn: () => getAiHelpDistribution(range.from, range.to) });

  return <AppShell menu={adminMenu} title="Thống kê AI" breadcrumb={['Trang chủ', 'Hệ thống', 'Thống kê AI']}
    userName={user?.fullName ?? ''} roleLabel="Quản trị viên" compactHeader area="admin"
    onLogout={() => { logout(); navigate(PATHS.login); }}>
    <h1 className="mb-1 text-xl font-bold">Thống kê sử dụng AI và mức hỗ trợ</h1>
    <p className="mb-4 text-sm text-muted-foreground">Số liệu theo ngày UTC. Lượt gọi AI trực tiếp được lưu tối đa 120 ngày; các lượt dùng mô phỏng không được ghi vào thống kê này.</p>
    <Card className="mb-4 flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-sm">Từ ngày<Input type="date" value={from} max={today} onChange={(event) => setFrom(event.target.value)} /></label>
      <label className="flex flex-col gap-1 text-sm">Đến ngày<Input type="date" value={to} max={today} onChange={(event) => setTo(event.target.value)} /></label>
      <Button disabled={rangeError} onClick={() => setRange({ from, to })}>Xem thống kê</Button>
      {rangeError && <span className="text-sm text-destructive">Chọn khoảng từ 1 đến 120 ngày.</span>}
    </Card>
    {(usage.isPending || help.isPending) && <p>Đang tải số liệu…</p>}
    {(usage.isError || help.isError) && <Card className="mb-4 text-destructive">Không tải được thống kê. Hãy thử lại.</Card>}
    {usage.data && help.data && <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card><p className="text-sm text-muted-foreground">Lượt gọi AI</p><p className="text-2xl font-bold">{number(usage.data.totals.requests)}</p></Card>
        <Card><p className="text-sm text-muted-foreground">Lượt lỗi</p><p className="text-2xl font-bold">{number(usage.data.totals.errors)}</p></Card>
        <Card><p className="text-sm text-muted-foreground">Bài làm có hỗ trợ AI</p><p className="text-2xl font-bold">{number(help.data.assistedAttempts)} / {number(help.data.totalAttempts)}</p></Card>
        <Card><p className="text-sm text-muted-foreground">Tổng lượt hỗ trợ</p><p className="text-2xl font-bold">{number(help.data.helpCount)}</p></Card>
      </div>
      <Card>
        <h2 className="mb-3 font-semibold">Lượt gọi AI theo ngày</h2>
        <div className="h-64" role="img" aria-label="Biểu đồ lượt gọi AI và lượt lỗi theo ngày">
          <ResponsiveContainer width="100%" height="100%"><BarChart data={usage.data.days}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tickFormatter={(date: string) => date.slice(5)} /><YAxis allowDecimals={false} /><Tooltip /><Legend /><Bar dataKey="requests" name="Lượt gọi" fill="#2563eb" /><Bar dataKey="errors" name="Lượt lỗi" fill="#ef4444" /></BarChart></ResponsiveContainer>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Token đầu vào: {number(usage.data.totals.inputTokens)} · Token đầu ra: {number(usage.data.totals.outputTokens)} · Chi phí ước tính: {usage.data.totals.estimatedCostUsd === null ? 'Chưa có giá' : `$${usage.data.totals.estimatedCostUsd.toFixed(4)}`} ({number(usage.data.totals.pricedRequests)} lượt có giá)</p>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><h2 className="mb-3 font-semibold">Theo tính năng</h2>
          {usage.data.features.length === 0 ? <p className="text-sm text-muted-foreground">Chưa có lượt gọi AI trong khoảng này.</p> :
            <div className="space-y-2">{usage.data.features.map((item) => <div className="flex justify-between gap-3 text-sm" key={item.feature}><span>{item.feature}</span><span>{number(item.requests)} lượt · {number(item.errors)} lỗi</span></div>)}</div>}
        </Card>
        <Card><h2 className="mb-3 font-semibold">Phân bố mức hỗ trợ trong bài đã nộp</h2>
          <p className="mb-3 text-sm text-muted-foreground">Không tính lượt kiểm tra độc lập. Cần xác minh: {number(help.data.verificationRequired)} bài · Tỷ lệ hỗ trợ trung bình: {(help.data.averageHelpRatio * 100).toFixed(1)}%.</p>
          <div className="space-y-2">{help.data.levels.map((item) => <div className="text-sm" key={item.level}><div className="mb-1 flex justify-between"><span>{levelNames[item.level]}</span><span>{number(item.attempts)} ({item.percent}%)</span></div><div className="h-2 rounded bg-muted"><div className="h-2 rounded bg-blue-600" style={{ width: `${item.percent}%` }} /></div></div>)}</div>
        </Card>
      </div>
    </div>}
  </AppShell>;
}
