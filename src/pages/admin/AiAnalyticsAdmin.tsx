import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Activity, AlertTriangle, CalendarDays, CheckCircle2, Sparkles } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AppShell } from '@/layouts/AppShell';
import { adminMenu } from '@/config/menu.admin';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/DialogForm';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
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

  return (
    <AppShell
      menu={adminMenu}
      title="Thống kê AI"
      breadcrumb={['Trang chủ', 'Hệ thống', 'Cấu hình hệ thống', 'Thống kê AI']}
      userName={user?.fullName ?? ''}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-4">
        <h1 className="text-xl font-bold text-foreground">Thống kê sử dụng AI và mức hỗ trợ</h1>
        <p className="text-sm text-muted-foreground">
          Số liệu theo ngày UTC. Lượt gọi AI trực tiếp được lưu tối đa 120 ngày; các lượt dùng mô phỏng không được ghi vào thống kê này.
        </p>
      </div>

      <Card className="mb-5 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <FormField label="Từ ngày">
            <Input type="date" value={from} max={today} onChange={(event) => setFrom(event.target.value)} />
          </FormField>
          <FormField label="Đến ngày">
            <Input type="date" value={to} max={today} onChange={(event) => setTo(event.target.value)} />
          </FormField>
          <Button type="button" disabled={rangeError} onClick={() => setRange({ from, to })}>
            <CalendarDays className="h-4 w-4" /> Xem thống kê
          </Button>
          {rangeError && <span className="text-sm text-danger">Chọn khoảng từ 1 đến 120 ngày.</span>}
        </div>
      </Card>

      {(usage.isPending || help.isPending) && (
        <Card className="p-6 text-sm text-muted-foreground">Đang tải số liệu…</Card>
      )}
      {(usage.isError || help.isError) && (
        <Card className="mb-4 p-4 text-sm text-danger">Không tải được thống kê. Hãy thử lại.</Card>
      )}

      {usage.data && help.data && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={Activity} label="Lượt gọi AI" value={usage.data.totals.requests} tone="blue" />
            <StatCard icon={AlertTriangle} label="Lượt lỗi" value={usage.data.totals.errors} tone="blush" />
            <StatCard
              icon={CheckCircle2}
              label="Bài làm có hỗ trợ AI"
              value={help.data.assistedAttempts}
              suffix={` / ${number(help.data.totalAttempts)}`}
              tone="mint"
            />
            <StatCard icon={Sparkles} label="Tổng lượt hỗ trợ" value={help.data.helpCount} tone="amber" />
          </div>

          <Card className="p-5">
            <h2 className="mb-3 text-base font-semibold text-foreground">Lượt gọi AI theo ngày</h2>
            <div className="h-64" role="img" aria-label="Biểu đồ lượt gọi AI và lượt lỗi theo ngày">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={usage.data.days.map(({ requests, errors, ...day }) => ({
                  ...day,
                  successfulRequests: Math.max(0, requests - errors),
                  errors,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tickFormatter={(date: string) => date.slice(5)} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="successfulRequests" name="Lượt gọi thành công" stackId="calls" fill="var(--brand-primary)" />
                  <Bar dataKey="errors" name="Lượt lỗi" stackId="calls" fill="var(--status-danger)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Token đầu vào: {number(usage.data.totals.inputTokens)} · Token đầu ra: {number(usage.data.totals.outputTokens)} · Chi phí ước tính:{' '}
              {usage.data.totals.estimatedCostUsd === null ? 'Chưa có giá' : `$${usage.data.totals.estimatedCostUsd.toFixed(4)}`} ({number(usage.data.totals.pricedRequests)} lượt có giá)
            </p>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="mb-3 text-base font-semibold text-foreground">Theo tính năng</h2>
              {usage.data.features.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có lượt gọi AI trong khoảng này.</p>
              ) : (
                <div className="space-y-2">
                  {usage.data.features.map((item) => (
                    <div
                      className="flex items-center justify-between gap-3 rounded-control border border-border bg-muted/20 px-3 py-2 text-sm"
                      key={item.feature}
                    >
                      <span className="font-medium text-foreground">{item.feature}</span>
                      <div className="flex items-center gap-2">
                        <StatusBadge variant="info">{number(item.requests)} lượt</StatusBadge>
                        {item.errors > 0 && <StatusBadge variant="danger">{number(item.errors)} lỗi</StatusBadge>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h2 className="mb-1 text-base font-semibold text-foreground">Phân bố mức hỗ trợ trong bài đã nộp</h2>
              <p className="mb-4 text-xs text-muted-foreground">
                Không tính lượt kiểm tra độc lập. Cần xác minh: {number(help.data.verificationRequired)} bài · Tỷ lệ hỗ trợ trung bình:{' '}
                {(help.data.averageHelpRatio * 100).toFixed(1)}%.
              </p>
              <div className="space-y-3">
                {help.data.levels.map((item) => (
                  <div className="text-sm" key={item.level}>
                    <div className="mb-1 flex justify-between">
                      <span className="font-medium text-foreground">{levelNames[item.level]}</span>
                      <span className="text-muted-foreground">
                        {number(item.attempts)} ({item.percent}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-2 rounded-full bg-primary transition-all" style={{ width: `${item.percent}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
