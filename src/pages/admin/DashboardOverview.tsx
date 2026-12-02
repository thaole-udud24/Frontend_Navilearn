import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PATHS } from '@/routes/paths';
import { ENDPOINTS } from '@/services/endpoints';
import { acknowledgeSystemAlert, type AuditEntry, type SystemAlert, type SystemLog, type SystemMetrics } from '@/services/system-monitor';
import type { ApiSuccess } from '@/types/api.d';
import { saveBlob } from '@/utils/download';
import { toCsv } from '@/utils/csv';
import { request } from '@/utils/request';

type Counts = Record<string, number>;

interface Overview {
  users: {
    roles: Counts; active: number; locked: number; dailyUsers: number; weeklyUsers: number;
    registrations: { date: string; total: number }[];
  };
  subjectCount: number;
  documents: { shared: Counts; personal: Counts };
  attempts: { kind: string; count: number; avgScore: number | null }[];
  mastery: Counts;
  risk: { weak: number; decay: number; behind: number; ai: number };
  pending: { questions: number; ai: number; feedback: number };
  ai: { requests: number; errors: number; estimatedCostUsd: number | null; assistance: Counts; status: string };
  system: {
    health: { status: string };
    metrics: SystemMetrics;
    errors: SystemLog[];
    alerts: SystemAlert[];
    disk: { database: { storageBytes: number }; backups: { sizeBytes: number } } | null;
    backup: { createdAt: string; sizeBytes: number } | null;
    audits: AuditEntry[];
  };
}

type Metric = [string, string | number];
const sum = (counts: Counts) => Object.values(counts).reduce((total, count) => total + count, 0);
const value = (count: number | undefined) => (count ?? 0).toLocaleString('vi-VN');
const dateTime = (date: string) => new Date(date).toLocaleString('vi-VN');
const mb = (bytes: number) => `${(bytes / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`;

function Metrics({ rows }: { rows: Metric[] }) {
  return <dl className="space-y-2">
    {rows.map(([label, number]) => <div key={label} className="flex items-center justify-between gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="shrink-0 text-right font-semibold">{typeof number === 'number' ? value(number) : number}</dd>
    </div>)}
  </dl>;
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <Card><CardTitle className="mb-4">{title}</CardTitle>{children}</Card>;
}

const kinds: Record<string, string> = { practice: 'Luyện tập', test: 'Kiểm tra', mock_exam: 'Thi thử', unknown: 'Chưa phân loại' };
const statuses: Record<string, string> = { ok: 'Hoạt động', error: 'Có lỗi gần nhất', unconfigured: 'Chưa cấu hình', unknown: 'Chưa có kết quả' };

export function DashboardOverview({ days, onDaysChange, onRefresh }: {
  days: 7 | 30 | 90;
  onDaysChange: (days: 7 | 30 | 90) => void;
  onRefresh: () => void;
}) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['admin-insights', 'overview', days],
    queryFn: async () => (await request.get<ApiSuccess<Overview>>(ENDPOINTS.adminInsights.overview, { params: { days } })).data.data,
  });
  const acknowledge = useMutation({
    mutationFn: acknowledgeSystemAlert,
    onSuccess: () => void client.invalidateQueries({ queryKey: ['admin-insights', 'overview'] }),
    onError: () => toast.error('Không xác nhận được cảnh báo'),
  });
  const data = query.data;
  const accountRows: Metric[] = data ? [
    ['Tổng tài khoản', sum(data.users.roles)], ['Sinh viên', data.users.roles.student ?? 0], ['Quản trị viên', data.users.roles.admin ?? 0],
    ['Tài khoản hoạt động', data.users.active], ['Đang bị khóa', data.users.locked],
    ['Đăng nhập trong 24 giờ', data.users.dailyUsers], ['Đăng nhập trong 7 ngày', data.users.weeklyUsers],
  ] : [];
  const learningRows: Metric[] = data ? [
    ['Môn dùng chung', data.subjectCount], ['Tài liệu cá nhân', sum(data.documents.personal)],
    ['Cá nhân đã xử lý / lỗi', `${value(data.documents.personal.READY)} / ${value(data.documents.personal.FAILED_NO_TEXT)}`],
    ['Tài liệu dùng chung', sum(data.documents.shared)],
    ['Dùng chung đã xử lý / lỗi', `${value(data.documents.shared.processed)} / ${value(data.documents.shared.error)}`],
  ] : [];
  const masteryRows: Metric[] = data ? [['0–29', data.mastery[0] ?? 0], ['30–59', data.mastery[30] ?? 0],
    ['60–79', data.mastery[60] ?? 0], ['80–100', data.mastery[80] ?? 0]] : [];
  const riskRows: Metric[] = data ? [
    ['Thành thạo dưới ngưỡng', data.risk.weak], ['Quá hạn ôn tập', data.risk.decay],
    ['Có buổi học quá hạn', data.risk.behind], ['Cần kiểm chứng độc lập', data.risk.ai],
  ] : [];
  const aiRows: Metric[] = data ? [
    ['Yêu cầu AI ghi nhận', data.ai.requests], ['Lỗi AI', data.ai.errors],
    ['Chi phí ước tính (USD)', data.ai.estimatedCostUsd == null ? 'Chưa có dữ liệu giá' : data.ai.estimatedCostUsd.toFixed(4)],
    ['Trạng thái AI', statuses[data.ai.status] ?? data.ai.status],
    ...[0, 1, 2, 3, 4].map((level): Metric => [`Lượt làm bài có mức hỗ trợ ${level}`, data.ai.assistance[level] ?? 0]),
  ] : [];
  const systemRows: Metric[] = data ? [
    ['Tình trạng hệ thống', data.system.health.status === 'ok' ? 'Hoạt động' : 'Suy giảm'],
    ['Độ trễ P95 (1 giờ)', `${data.system.metrics.p95LatencyMs} ms`],
    ['Lỗi hệ thống (1 giờ)', data.system.metrics.errorCount],
    ['Dung lượng cơ sở dữ liệu', data.system.disk ? mb(data.system.disk.database.storageBytes) : 'Không có dữ liệu'],
    ['Dung lượng các bản sao lưu', data.system.disk ? mb(data.system.disk.backups.sizeBytes) : 'Không có dữ liệu'],
    ['Bản sao lưu gần nhất', data.system.backup ? dateTime(data.system.backup.createdAt) : 'Chưa có'],
  ] : [];
  const attemptRows: Metric[] = data?.attempts.map((item) => [
    kinds[item.kind] ?? item.kind, `${value(item.count)} lượt · ${item.avgScore ?? '—'} điểm`,
  ]) ?? [];

  const exportOverview = () => {
    if (!data) return;
    const rows = [...accountRows, ...learningRows, ...attemptRows, ...masteryRows.map(([label, count]): Metric =>
      [`Mastery ${label}`, count]), ...riskRows, ...aiRows, ...systemRows,
      ['Báo lỗi câu hỏi', data.pending.questions], ['Báo cáo AI', data.pending.ai], ['Phản hồi chưa xử lý', data.pending.feedback],
    ] as Metric[];
    saveBlob(new Blob([toCsv(rows, [
      { header: 'Chỉ số', value: ([label]) => label },
      { header: 'Giá trị', value: ([, metric]) => metric },
    ])], { type: 'text/csv;charset=utf-8' }), `tong-quan-navilearn-${days}-ngay.csv`);
  };

  return <section className="space-y-4">
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 text-sm">
        Khoảng báo cáo
        <select className="rounded-control border border-border bg-card px-2 py-1.5" value={days}
          onChange={(event) => onDaysChange(Number(event.target.value) as typeof days)}>
          {[7, 30, 90].map((period) => <option value={period} key={period}>{period} ngày</option>)}
        </select>
      </label>
      <Button variant="outline" size="sm" onClick={() => { onRefresh(); void client.invalidateQueries({ queryKey: ['admin-insights'] }); }}
        disabled={query.isFetching}>Làm mới</Button>
      <Button variant="outline" size="sm" onClick={exportOverview} disabled={!data}>Xuất tổng quan CSV</Button>
      <Button variant="ghost" size="sm" asChild><Link to={PATHS.admin.reportItems}>Xem báo cáo chi tiết</Link></Button>
    </div>
    {query.isLoading && <p role="status" className="text-sm text-muted-foreground">Đang tải số liệu tổng quan…</p>}
    {query.isError && <p role="alert" className="text-sm text-danger">Không tải được số liệu tổng quan. Hãy thử làm mới.</p>}
    {data && <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Panel title="Tài khoản"><Metrics rows={accountRows} /></Panel>
        <Panel title="Tài khoản mới theo ngày">
          {data.users.registrations.length ? <ResponsiveContainer width="100%" height={176}>
            <BarChart data={data.users.registrations}><XAxis dataKey="date" tickFormatter={(day) => String(day).slice(5)} />
              <YAxis allowDecimals={false} width={30} /><Tooltip /><Bar name="Tài khoản mới" dataKey="total" fill="var(--primary)" />
            </BarChart>
          </ResponsiveContainer> : <p className="text-sm text-muted-foreground">Chưa có tài khoản mới trong kỳ.</p>}
        </Panel>
        <Panel title="Danh mục và tài liệu"><Metrics rows={learningRows} /></Panel>
        <Panel title="Kết quả luyện tập và đánh giá">
          {attemptRows.length ? <Metrics rows={attemptRows} /> : <p className="text-sm text-muted-foreground">Chưa có lượt làm bài trong kỳ.</p>}
        </Panel>
        <Panel title="Phân bố điểm Mastery"><Metrics rows={masteryRows} /></Panel>
        <Panel title="Sinh viên theo nhóm rủi ro"><Metrics rows={riskRows} /></Panel>
        <Panel title="Sử dụng AI"><Metrics rows={aiRows} /></Panel>
        <Panel title="Việc cần xử lý">
          <ul className="space-y-2 text-sm">
            <li><Link className="text-primary hover:underline" to={PATHS.admin.questionIssueReports}>Báo lỗi câu hỏi · {data.pending.questions}</Link></li>
            <li><Link className="text-primary hover:underline" to={PATHS.admin.monitoringItems}>Báo cáo câu trả lời AI · {data.pending.ai}</Link></li>
            <li><Link className="text-primary hover:underline" to={PATHS.admin.adminReportItems}>Phản hồi người dùng · {data.pending.feedback}</Link></li>
          </ul>
        </Panel>
        <Panel title="Hệ thống và lưu trữ"><Metrics rows={systemRows} /></Panel>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Cảnh báo hệ thống">
          {!data.system.alerts.length && <p className="text-sm text-muted-foreground">Không có cảnh báo đang mở.</p>}
          <ul className="space-y-2">
            {data.system.alerts.map((alert) => <li className="flex flex-wrap items-center justify-between gap-2 text-sm" key={alert._id}>
              <span>{alert.message} ({alert.value} / {alert.threshold})</span>
              {alert.acknowledgedAt ? <span className="text-muted-foreground">Đã xác nhận</span>
                : <Button size="sm" variant="outline" disabled={acknowledge.isPending}
                  onClick={() => acknowledge.mutate(alert._id)}>Xác nhận</Button>}
            </li>)}
          </ul>
        </Panel>
        <Panel title="Lỗi hệ thống gần đây">
          {!data.system.errors.length && <p className="text-sm text-muted-foreground">Chưa ghi nhận lỗi.</p>}
          <ul className="space-y-2 text-sm">{data.system.errors.map((error) =>
            <li className="break-words" key={error._id}>{error.status} · {error.message || 'Lỗi máy chủ'} · {dateTime(error.createdAt)}</li>)}</ul>
        </Panel>
        <Panel title="Hoạt động quản trị gần đây">
          {!data.system.audits.length && <p className="text-sm text-muted-foreground">Chưa có hoạt động quản trị.</p>}
          <ul className="space-y-2 text-sm">{data.system.audits.map((audit, i) => <li key={audit._id ?? i}>
            {audit.actor?.fullName ?? 'Quản trị viên'} · {audit.action} · {dateTime(audit.createdAt)}
          </li>)}</ul>
        </Panel>
      </div>
    </>}
  </section>;
}
