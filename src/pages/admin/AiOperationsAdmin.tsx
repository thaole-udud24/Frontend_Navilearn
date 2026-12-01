import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AppShell } from '@/layouts/AppShell';
import { adminMenu } from '@/config/menu.admin';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { getAiServiceStatus, listAiAnswerReports, requestAiReindex, resolveAiAnswerReport } from '@/services/ai-config';

const validId = (value: string) => /^[a-f\d]{24}$/i.test(value.trim());
const dateTime = (value: string) => new Date(value).toLocaleString('vi-VN');

export default function AiOperationsAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const client = useQueryClient();
  const [reportStatus, setReportStatus] = useState<'open' | 'resolved'>('open');
  const [page, setPage] = useState(1);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [scope, setScope] = useState<'personal' | 'shared'>('shared');
  const [target, setTarget] = useState<'documentId' | 'conceptId'>('documentId');
  const [targetId, setTargetId] = useState('');
  const reports = useQuery({ queryKey: ['ai-answer-reports', reportStatus, page], queryFn: () => listAiAnswerReports(reportStatus, page) });
  const service = useQuery({ queryKey: ['ai-service-status'], queryFn: getAiServiceStatus });
  const resolve = useMutation({ mutationFn: ({ id, note }: { id: string; note: string }) => resolveAiAnswerReport(id, note),
    onSuccess: () => { toast.success('Đã xử lý báo cáo'); void client.invalidateQueries({ queryKey: ['ai-answer-reports'] }); },
    onError: () => toast.error('Không xử lý được báo cáo') });
  const reindex = useMutation({ mutationFn: () => requestAiReindex(scope, target === 'documentId' ? targetId.trim() : undefined, target === 'conceptId' ? targetId.trim() : undefined),
    onSuccess: (result) => { toast.success(`Đã yêu cầu lập chỉ mục lại ${result.queued} tài liệu`); setTargetId(''); void client.invalidateQueries({ queryKey: ['ai-service-status'] }); },
    onError: () => toast.error('Không thể yêu cầu lập chỉ mục lại. Hãy kiểm tra trạng thái AI và mã tài liệu hoặc môn.') });

  return <AppShell menu={adminMenu} title="Báo cáo và chỉ mục AI" breadcrumb={['Trang chủ', 'Hệ thống', 'Báo cáo và chỉ mục AI']}
    userName={user?.fullName ?? ''} roleLabel="Quản trị viên" compactHeader area="admin"
    onLogout={() => { logout(); navigate(PATHS.login); }}>
    <h1 className="mb-4 text-xl font-bold">Báo cáo và chỉ mục AI</h1>
    <div className="space-y-4">
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Trạng thái dịch vụ AI</h2><Button variant="outline" size="sm" onClick={() => void service.refetch()}>Làm mới</Button></div>
        {service.isPending && <p>Đang tải trạng thái…</p>}
        {service.isError && <p className="text-destructive">Không tải được trạng thái dịch vụ.</p>}
        {service.data && <div className="space-y-2 text-sm">
          <p>Nhà cung cấp: {service.data.provider} · Model: {service.data.model} · Chế độ: {service.data.mode === 'live' ? 'Trực tiếp' : 'Mô phỏng'} · Phân tích tài liệu: {service.data.documentAnalysisEnabled ? 'Bật' : 'Tắt'}</p>
          <p>Lượt gọi gần nhất: {service.data.lastUsage ? `${dateTime(service.data.lastUsage.createdAt)} · ${service.data.lastUsage.success ? 'Thành công' : 'Lỗi'} · ${service.data.lastUsage.feature}` : 'Chưa có dữ liệu'}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(['personal', 'shared'] as const).map((kind) => <div key={kind} className="rounded border p-3">
              <strong>{kind === 'personal' ? 'Tài liệu cá nhân' : 'Tài liệu chia sẻ'}</strong>
              <p>Tổng: {service.data.index[kind].total} · Đã lập chỉ mục: {service.data.index[kind].indexed} · Chưa hoàn tất: {service.data.index[kind].pending} · Có lỗi: {service.data.index[kind].failed}</p>
            </div>)}
          </div>
        </div>}
      </Card>
      <Card>
        <h2 className="mb-2 font-semibold">Lập chỉ mục lại</h2>
        <p className="mb-3 text-sm text-muted-foreground">Chọn tài liệu hoặc môn cần xử lý. Tiến trình nền sẽ xử lý các tài liệu hợp lệ; có thể theo dõi số lượng ở trên.</p>
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <label className="flex flex-col gap-1">Loại tài liệu<select className="h-10 rounded border bg-background px-3" value={scope} onChange={(event) => setScope(event.target.value as 'personal' | 'shared')}><option value="shared">Chia sẻ</option><option value="personal">Cá nhân</option></select></label>
          <label className="flex flex-col gap-1">Phạm vi<select className="h-10 rounded border bg-background px-3" value={target} onChange={(event) => setTarget(event.target.value as 'documentId' | 'conceptId')}><option value="documentId">Một tài liệu</option><option value="conceptId">Một môn</option></select></label>
          <label className="flex min-w-64 flex-col gap-1">{target === 'documentId' ? 'Mã tài liệu' : 'Mã môn'}<Input value={targetId} onChange={(event) => setTargetId(event.target.value)} placeholder="ObjectId gồm 24 ký tự" /></label>
          <Button disabled={!validId(targetId) || reindex.isPending || service.data?.mode !== 'live' || !service.data.documentAnalysisEnabled} onClick={() => reindex.mutate()}>Yêu cầu lập chỉ mục lại</Button>
        </div>
      </Card>
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Báo cáo câu trả lời AI sai hoặc không phù hợp</h2>
          <select className="h-10 rounded border bg-background px-3 text-sm" value={reportStatus} onChange={(event) => { setReportStatus(event.target.value as 'open' | 'resolved'); setPage(1); }}><option value="open">Chưa xử lý</option><option value="resolved">Đã xử lý</option></select>
        </div>
        {reports.isPending && <p>Đang tải báo cáo…</p>}
        {reports.isError && <p className="text-destructive">Không tải được báo cáo.</p>}
        {reports.data?.data.length === 0 && <p className="text-sm text-muted-foreground">Không có báo cáo trong nhóm này.</p>}
        <div className="space-y-3">{reports.data?.data.map((item) => <div key={item._id} className="rounded border p-3 text-sm">
          <div className="mb-2 flex justify-between gap-2"><strong>{item.kind}</strong><span>{dateTime(item.reportedAt)}</span></div>
          <p><strong>Lý do:</strong> {item.reportReason}</p><p className="mt-1"><strong>Câu hỏi:</strong> {item.prompt}</p><p className="mt-1 whitespace-pre-wrap"><strong>Câu trả lời:</strong> {item.response}</p>
          {item.reportStatus === 'resolved' ? <p className="mt-2 text-muted-foreground">Đã xử lý: {item.resolutionNote || 'Không có ghi chú'}</p> :
            <div className="mt-3 flex flex-wrap gap-2"><Input className="min-w-64 flex-1" placeholder="Ghi chú cách xử lý" maxLength={1000} value={notes[item._id] ?? ''} onChange={(event) => setNotes((current) => ({ ...current, [item._id]: event.target.value }))} /><Button disabled={!notes[item._id]?.trim() || resolve.isPending} onClick={() => resolve.mutate({ id: item._id, note: notes[item._id].trim() })}>Đánh dấu đã xử lý</Button></div>}
        </div>)}</div>
        <div className="mt-3 flex items-center gap-3 text-sm"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span>Trang {page} / {reports.data?.meta?.totalPages || 1}</span><Button variant="outline" size="sm" disabled={page >= (reports.data?.meta?.totalPages || 1)} onClick={() => setPage(page + 1)}>Sau</Button></div>
      </Card>
    </div>
  </AppShell>;
}
