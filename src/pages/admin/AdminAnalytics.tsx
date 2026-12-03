import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { AppShell } from '@/layouts/AppShell';
import { adminMenu } from '@/config/menu.admin';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { saveBlob } from '@/utils/download';
import { compareAnalytics, createAnalyticsReport, deleteAnalyticsReport, exportAnalyticsReport, getAnalyticsReport,
  getAnalyticsSnapshot, listAnalyticsReports, listAnalyticsSubjects } from '@/services/admin-analytics';
import type { AnalyticsFilters, AnalyticsSnapshot, ComparisonMetric, ComparisonQuery } from '@/services/admin-analytics';

const day = (date: Date) => date.toISOString().slice(0, 10);
const today = day(new Date());
const monthAgo = day(new Date(Date.now() - 29 * 86400000));
const priorMonthEnd = day(new Date(Date.now() - 30 * 86400000));
const priorMonthStart = day(new Date(Date.now() - 59 * 86400000));
const value = (number: number) => number.toLocaleString('vi-VN');
const metricLabels: Record<ComparisonMetric, string> = {
  registrations: 'Tài khoản đăng ký', activeUsers: 'Người dùng đăng nhập', subjectEnrollments: 'Lượt đăng ký môn',
  documentUploads: 'Tài liệu tải lên', assessmentAttempts: 'Lượt nộp bài', feedbackReports: 'Phản hồi người dùng',
};
const validRange = (from: string, to: string) => {
  const span = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Boolean(from && to) && Number.isFinite(span) && span >= 0 && span < 366 * 86400000;
};

function Stat({ label, count }: { label: string; count: number }) {
  return <div className="rounded border p-3"><p className="text-sm text-muted-foreground">{label}</p><p className="text-xl font-semibold">{value(count)}</p></div>;
}

function Snapshot({ data }: { data: AnalyticsSnapshot }) {
  return <div className="space-y-4">
    <Card><h2 className="mb-3 font-semibold">Người dùng và tài khoản</h2>
      <p className="mb-3 text-sm text-muted-foreground">Tổng tài khoản là trạng thái hiện tại; đăng ký và đăng nhập tính trong kỳ. Bộ lọc môn không áp dụng cho nhóm này.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Stat label="Học sinh" count={data.users.byRole.student || 0} /><Stat label="Quản trị viên" count={data.users.byRole.admin || 0} /><Stat label="Đăng ký trong kỳ" count={data.users.registrations} /><Stat label="Đăng nhập trong kỳ" count={data.users.activeUsers} /></div>
      <div className="mt-3 h-40" role="img" aria-label="Biểu đồ số tài khoản theo vai trò"><ResponsiveContainer width="100%" height="100%"><BarChart data={Object.entries(data.users.byRole).map(([role, count]) => ({ role: role === 'student' ? 'Học sinh' : role === 'admin' ? 'Quản trị' : role, count }))}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="role" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><Tooltip /><Bar dataKey="count" name="Tài khoản" fill="var(--brand-primary)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
    </Card>
    <Card><h2 className="mb-3 font-semibold">Sử dụng môn học và tài liệu</h2>
      <div className="mb-4 grid gap-3 sm:grid-cols-3"><Stat label="Lượt đăng ký môn" count={data.subjects.enrollments} /><Stat label="Tài liệu cá nhân tải lên" count={data.subjects.personalDocuments} /><Stat label="Tài liệu chia sẻ tải lên" count={data.subjects.sharedDocuments} /></div>
      {data.subjects.bySubject.length ? <div className="space-y-2 text-sm">{data.subjects.bySubject.map((row) => <div key={row.subjectId || 'custom'} className="flex justify-between border-b pb-1"><span>{row.name}</span><strong>{value(row.enrollments)} lượt</strong></div>)}</div> : <p className="text-sm text-muted-foreground">Chưa có lượt đăng ký môn trong kỳ.</p>}
    </Card>
    <Card><h2 className="mb-3 font-semibold">Luyện tập và đánh giá</h2>
      <div className="mb-4 grid gap-3 sm:grid-cols-3"><Stat label="Lượt nộp bài" count={data.assessments.totalAttempts} /><Stat label="Lượt đạt" count={data.assessments.passed} /><Stat label="Điểm trung bình" count={data.assessments.averageScore} /></div>
      <div className="h-52" role="img" aria-label="Lượt nộp bài theo ngày"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.assessments.byDay}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="date" tickFormatter={(text: string) => text.slice(5)} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><Tooltip /><Bar dataKey="attempts" name="Lượt nộp" fill="var(--brand-primary)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
      <div className="mt-3 space-y-1 text-sm">{data.assessments.byKind.map((row) => <p key={row.kind}>{row.kind}: {value(row.attempts)} lượt · {row.passRate}% đạt · điểm trung bình {row.averageScore}</p>)}</div>
    </Card>
    <Card><h2 className="mb-3 font-semibold">Phân bố Mastery toàn hệ thống</h2>
      <p className="mb-3 text-sm text-muted-foreground">Mastery là trạng thái hiện tại; bộ lọc thời gian không áp dụng. Bộ lọc môn vẫn được áp dụng.</p>
      <div className="mb-3 grid gap-3 sm:grid-cols-2"><Stat label="Số bản ghi Mastery" count={data.mastery.total} /><Stat label="Điểm trung bình" count={data.mastery.averageScore} /></div>
      <div className="space-y-2 text-sm">{Object.entries(data.mastery.distribution).map(([bucket, count]) => <div key={bucket} className="flex justify-between border-b pb-1"><span>Mức {bucket}–{bucket === '80' ? '100' : bucket === '60' ? '79' : bucket === '30' ? '59' : '29'}</span><strong>{value(count)}</strong></div>)}</div>
      <div className="mt-3 h-44" role="img" aria-label="Biểu đồ phân bố điểm Mastery"><ResponsiveContainer width="100%" height="100%"><BarChart data={Object.entries(data.mastery.distribution).map(([bucket, count]) => ({ bucket, count }))}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="bucket" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><Tooltip /><Bar dataKey="count" name="Số bản ghi" fill="var(--status-success)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
    </Card>
    <Card><h2 className="mb-3 font-semibold">Hỗ trợ và phản hồi</h2>
      <p className="mb-3 text-sm text-muted-foreground">Số báo cáo trong kỳ trên toàn hệ thống; bộ lọc môn không áp dụng.</p>
      <div className="grid gap-3 sm:grid-cols-3"><Stat label="Phản hồi người dùng" count={data.support.feedbackReports} /><Stat label="Câu trả lời AI bị báo sai" count={data.support.aiAnswerReports} /><Stat label="Báo lỗi câu hỏi" count={data.support.questionIssueReports} /></div>
    </Card>
    {data.risk && <Card><h2 className="mb-3 font-semibold">Rủi ro học tập theo nhóm</h2>
      <p className="mb-3 text-sm text-muted-foreground">Tổng hợp cảnh báo đang hiện cho học viên ở mỗi lần quét hằng ngày. Chỉ có lịch sử từ {data.risk.firstRecordedDay || 'khi hệ thống bắt đầu ghi nhận'}; không áp dụng bộ lọc môn. “Học viên-ngày” tính một học viên một lần trong mỗi nhóm ở mỗi ngày.</p>
      <div className="mb-3 grid gap-3 sm:grid-cols-3"><Stat label="Học viên có nguy cơ (ngày mới nhất)" count={data.risk.latest?.atRiskStudents || 0} /><Stat label="Học viên đã quét (ngày mới nhất)" count={data.risk.latest?.scannedStudents || 0} /><Stat label="Ngày quét chưa đầy đủ" count={data.risk.partialDays} /></div>
      {data.risk.days.length ? <div className="h-48" role="img" aria-label="Biểu đồ học viên có nguy cơ theo ngày"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.risk.days}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="day" tickFormatter={(text: string) => text.slice(5)} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><Tooltip /><Bar dataKey="atRiskStudents" name="Học viên có nguy cơ" fill="var(--status-danger)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div> : <p className="text-sm text-muted-foreground">Chưa có bản ghi rủi ro trong khoảng ngày này.</p>}
      <div className="mt-3 space-y-1 text-sm">{Object.entries(data.risk.byTypeStudentDays).map(([type, count]) => <p key={type}>{type}: {value(count)} học viên-ngày</p>)}</div>
      {Object.keys(data.risk.byTypeStudentDays).length > 0 && <div className="mt-3 h-44" role="img" aria-label="Biểu đồ rủi ro theo nhóm"><ResponsiveContainer width="100%" height="100%"><BarChart data={Object.entries(data.risk.byTypeStudentDays).map(([type, count]) => ({ type, count }))}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="type" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><Tooltip /><Bar dataKey="count" name="Học viên-ngày" fill="var(--status-warning)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>}
    </Card>}
  </div>;
}

export default function AdminAnalytics() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const [tab, setTab] = useState<'statistics' | 'comparison' | 'saved'>('statistics');
  const [from, setFrom] = useState(monthAgo);
  const [to, setTo] = useState(today);
  const [subjectId, setSubjectId] = useState('');
  const [applied, setApplied] = useState<AnalyticsFilters>({ from: monthAgo, to: today });
  const [title, setTitle] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [metric, setMetric] = useState<ComparisonMetric>('assessmentAttempts');
  const [from1, setFrom1] = useState(priorMonthStart);
  const [to1, setTo1] = useState(priorMonthEnd);
  const [from2, setFrom2] = useState(monthAgo);
  const [to2, setTo2] = useState(today);
  const [comparisonQuery, setComparisonQuery] = useState<ComparisonQuery | null>(null);

  const subjects = useQuery({ queryKey: ['admin-analytics-subjects'], queryFn: listAnalyticsSubjects });
  const snapshot = useQuery({ queryKey: ['admin-analytics-snapshot', applied], queryFn: () => getAnalyticsSnapshot(applied) });
  const comparison = useQuery({ queryKey: ['admin-analytics-comparison', comparisonQuery], queryFn: () => compareAnalytics(comparisonQuery!), enabled: Boolean(comparisonQuery) });
  const reports = useQuery({ queryKey: ['admin-analytics-reports', page], queryFn: () => listAnalyticsReports(page) });
  const selected = useQuery({ queryKey: ['admin-analytics-report', selectedId], queryFn: () => getAnalyticsReport(selectedId), enabled: Boolean(selectedId) });
  const create = useMutation({ mutationFn: () => createAnalyticsReport(title.trim(), applied),
    onSuccess: () => { toast.success('Đã lưu báo cáo'); setTitle(''); void client.invalidateQueries({ queryKey: ['admin-analytics-reports'] }); },
    onError: () => toast.error('Không lưu được báo cáo') });
  const remove = useMutation({ mutationFn: deleteAnalyticsReport,
    onSuccess: () => { toast.success('Đã xóa báo cáo'); setSelectedId(''); void client.invalidateQueries({ queryKey: ['admin-analytics-reports'] }); },
    onError: () => toast.error('Không xóa được báo cáo') });
  const download = useMutation({ mutationFn: async ({ id, format }: { id: string; format: 'xlsx' | 'pdf' }) => {
    const blob = await exportAnalyticsReport(id, format);
    saveBlob(blob, `navilearn-report-${id}.${format}`);
  }, onError: () => toast.error('Không xuất được báo cáo') });

  return <AppShell menu={adminMenu} title="Báo cáo quản trị" breadcrumb={['Trang chủ', 'Người học và vận hành', 'Báo cáo quản trị']}
    userName={user?.fullName ?? ''} roleLabel="Quản trị viên" compactHeader area="admin"
    onLogout={() => { logout(); navigate(PATHS.login); }}>
    <h1 className="mb-4 text-xl font-bold">Báo cáo quản trị</h1>
    <div className="mb-4 flex flex-wrap gap-2">{([['statistics', 'Thống kê'], ['comparison', 'So sánh hai kỳ'], ['saved', 'Báo cáo đã lưu']] as const).map(([key, label]) => <Button key={key} variant={tab === key ? 'default' : 'outline'} onClick={() => setTab(key)}>{label}</Button>)}</div>
    {tab === 'statistics' && <div className="space-y-4">
      <Card className="flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">Từ ngày<Input type="date" value={from} max={today} onChange={(event) => setFrom(event.target.value)} /></label>
        <label className="flex flex-col gap-1">Đến ngày<Input type="date" value={to} max={today} onChange={(event) => setTo(event.target.value)} /></label>
        <label className="flex flex-col gap-1">Môn học<select className="h-10 rounded border bg-background px-3" value={subjectId} onChange={(event) => setSubjectId(event.target.value)}><option value="">Tất cả</option>{subjects.data?.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label>
        <Button disabled={!validRange(from, to)} onClick={() => setApplied({ from, to, ...(subjectId ? { subjectId } : {}) })}>Áp dụng</Button>
        {!validRange(from, to) && <span className="text-destructive">Chọn kỳ từ 1 đến 366 ngày.</span>}
      </Card>
      {snapshot.isPending && <p>Đang tính thống kê…</p>}
      {snapshot.isError && <Card className="text-destructive">Không tải được thống kê.</Card>}
      {snapshot.data && <><Snapshot data={snapshot.data} />
        <Card className="flex flex-wrap items-end gap-3"><label className="flex min-w-64 flex-1 flex-col gap-1 text-sm">Tên báo cáo<Input value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} placeholder="Ví dụ: Báo cáo tháng 12" /></label><Button disabled={!title.trim() || create.isPending} onClick={() => create.mutate()}>Lưu báo cáo từ số liệu này</Button></Card>
      </>}
    </div>}
    {tab === 'comparison' && <div className="space-y-4">
      <Card className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <label className="flex flex-col gap-1">Chỉ số<select className="h-10 rounded border bg-background px-3" value={metric} onChange={(event) => setMetric(event.target.value as ComparisonMetric)}>{(Object.entries(metricLabels) as [ComparisonMetric, string][]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label className="flex flex-col gap-1">Kỳ 1 từ<Input type="date" value={from1} max={today} onChange={(event) => setFrom1(event.target.value)} /></label>
        <label className="flex flex-col gap-1">Kỳ 1 đến<Input type="date" value={to1} max={today} onChange={(event) => setTo1(event.target.value)} /></label>
        <label className="flex flex-col gap-1">Kỳ 2 từ<Input type="date" value={from2} max={today} onChange={(event) => setFrom2(event.target.value)} /></label>
        <label className="flex flex-col gap-1">Kỳ 2 đến<Input type="date" value={to2} max={today} onChange={(event) => setTo2(event.target.value)} /></label>
        <label className="flex flex-col gap-1">Môn học<select className="h-10 rounded border bg-background px-3" value={subjectId} onChange={(event) => setSubjectId(event.target.value)}><option value="">Tất cả</option>{subjects.data?.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label>
        <Button disabled={!validRange(from1, to1) || !validRange(from2, to2)} onClick={() => setComparisonQuery({ from1, to1, from2, to2, metric, ...(subjectId ? { subjectId } : {}) })}>So sánh</Button>
      </Card>
      {comparison.isFetching && <p>Đang so sánh…</p>}{comparison.isError && <Card className="text-destructive">Không tải được so sánh.</Card>}
      {comparison.data && <Card><h2 className="mb-3 font-semibold">{metricLabels[comparison.data.metric]}</h2><p className="mb-3 text-sm text-muted-foreground">{comparison.data.scope === 'global' ? 'Chỉ số toàn hệ thống, không lọc theo môn.' : 'Đã áp dụng bộ lọc môn nếu được chọn.'}</p><div className="grid gap-3 sm:grid-cols-2">{comparison.data.periods.map((period, index) => <Stat key={index} label={`Kỳ ${index + 1}: ${period.from} đến ${period.to}`} count={period.value} />)}</div><p className="mt-3 text-sm">Chênh lệch: {comparison.data.difference > 0 ? '+' : ''}{value(comparison.data.difference)} · {comparison.data.percentChange === null ? 'Không tính tỷ lệ khi kỳ đầu bằng 0' : `${comparison.data.percentChange}%`}</p></Card>}
    </div>}
    {tab === 'saved' && <div className="space-y-4"><Card><h2 className="mb-3 font-semibold">Báo cáo đã lưu</h2>
      {reports.isPending && <p>Đang tải…</p>}{reports.isError && <p className="text-destructive">Không tải được danh sách.</p>}
      {reports.data?.data.length === 0 && <p>Chưa có báo cáo.</p>}
      <div className="space-y-2">{reports.data?.data.map((item) => <button type="button" key={item._id} className="flex w-full justify-between rounded border p-3 text-left text-sm hover:bg-muted" onClick={() => setSelectedId(item._id)}><span>{item.title}</span><span>{item.filters.from} – {item.filters.to}</span></button>)}</div>
      <div className="mt-3 flex items-center gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span>Trang {page} / {reports.data?.meta?.totalPages || 1}</span><Button variant="outline" size="sm" disabled={page >= (reports.data?.meta?.totalPages || 1)} onClick={() => setPage(page + 1)}>Sau</Button></div>
    </Card>
      {selected.isPending && selectedId && <p>Đang tải báo cáo…</p>}
      {selected.isError && <Card className="text-destructive">Không tải được báo cáo đã lưu.</Card>}
      {selected.data?.snapshot && <><Card className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{selected.data.title}</h2><p className="text-sm text-muted-foreground">Số liệu lưu lúc {new Date(selected.data.createdAt).toLocaleString('vi-VN')}</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={download.isPending} onClick={() => download.mutate({ id: selected.data._id, format: 'xlsx' })}>Xuất Excel</Button><Button variant="outline" disabled={download.isPending} onClick={() => download.mutate({ id: selected.data._id, format: 'pdf' })}>Xuất PDF</Button><Button variant="destructive" disabled={remove.isPending} onClick={() => setConfirmDeleteId(selected.data._id)}>Xóa</Button></div></Card><Snapshot data={selected.data.snapshot} /></>}
    </div>}
    <ConfirmDialog
      open={Boolean(confirmDeleteId)}
      onOpenChange={(open) => { if (!open) setConfirmDeleteId(null); }}
      title="Xóa báo cáo đã lưu"
      description="Bạn có chắc chắn muốn xóa báo cáo đã lưu này? Hành động này không thể hoàn tác."
      onConfirm={() => { if (confirmDeleteId) remove.mutate(confirmDeleteId); }}
    />
  </AppShell>;
}
