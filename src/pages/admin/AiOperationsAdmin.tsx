import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCircle2, FileText, FolderOpen, RefreshCw } from 'lucide-react';
import { AppShell } from '@/layouts/AppShell';
import { adminMenu } from '@/config/menu.admin';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FormField } from '@/components/DialogForm';
import { StatusBadge } from '@/components/StatusBadge';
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
  const resolve = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => resolveAiAnswerReport(id, note),
    onSuccess: () => {
      toast.success('Đã đánh dấu đã xử lý');
      void client.invalidateQueries({ queryKey: ['ai-answer-reports'] });
    },
    onError: () => toast.error('Không xử lý được báo cáo'),
  });
  const reindex = useMutation({
    mutationFn: () =>
      requestAiReindex(
        scope,
        target === 'documentId' ? targetId.trim() : undefined,
        target === 'conceptId' ? targetId.trim() : undefined,
      ),
    onSuccess: (result) => {
      toast.success(`Đã yêu cầu lập chỉ mục lại ${result.queued} tài liệu`);
      setTargetId('');
      void client.invalidateQueries({ queryKey: ['ai-service-status'] });
    },
    onError: () =>
      toast.error('Không thể yêu cầu lập chỉ mục lại. Hãy kiểm tra trạng thái AI và mã tài liệu hoặc môn.'),
  });

  return (
    <AppShell
      menu={adminMenu}
      title="Báo cáo và chỉ mục AI"
      breadcrumb={['Trang chủ', 'Hệ thống', 'Cấu hình hệ thống', 'Báo cáo và chỉ mục AI']}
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
        <h1 className="text-xl font-bold text-foreground">Báo cáo và chỉ mục AI</h1>
        <p className="text-sm text-muted-foreground">
          Theo dõi trạng thái lập chỉ mục tài liệu, yêu cầu lập chỉ mục lại và xử lý báo cáo câu trả lời AI.
        </p>
      </div>

      <div className="space-y-5">
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="text-base font-semibold text-foreground">Trạng thái dịch vụ AI</h2>
            <Button type="button" variant="outline" size="sm" onClick={() => void service.refetch()}>
              <RefreshCw className="h-3.5 w-3.5" /> Làm mới
            </Button>
          </div>
          {service.isPending && <p className="text-sm text-muted-foreground">Đang tải trạng thái…</p>}
          {service.isError && <p className="text-sm text-danger">Không tải được trạng thái dịch vụ.</p>}
          {service.data && (
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge variant="info">
                  {service.data.provider} · {service.data.model}
                </StatusBadge>
                <StatusBadge variant={service.data.mode === 'live' ? 'success' : 'neutral'}>
                  Chế độ: {service.data.mode === 'live' ? 'Trực tiếp' : 'Mô phỏng'}
                </StatusBadge>
                <StatusBadge variant={service.data.documentAnalysisEnabled ? 'success' : 'neutral'}>
                  Phân tích tài liệu: {service.data.documentAnalysisEnabled ? 'Bật' : 'Tắt'}
                </StatusBadge>
              </div>
              <p className="text-xs text-muted-foreground">
                Lượt gọi gần nhất:{' '}
                {service.data.lastUsage
                  ? `${dateTime(service.data.lastUsage.createdAt)} · ${service.data.lastUsage.success ? 'Thành công' : 'Lỗi'} · ${service.data.lastUsage.feature}`
                  : 'Chưa có dữ liệu'}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {(['personal', 'shared'] as const).map((kind) => {
                  const Icon = kind === 'personal' ? FolderOpen : FileText;
                  const idx = service.data.index[kind];
                  return (
                    <div key={kind} className="rounded-control border border-border bg-muted/20 p-4">
                      <div className="mb-2 flex items-center gap-2 font-semibold text-foreground">
                        <Icon className="h-4 w-4 text-primary" />
                        <span>{kind === 'personal' ? 'Tài liệu cá nhân' : 'Tài liệu chia sẻ'}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <StatusBadge variant="neutral">Tổng: {idx.total}</StatusBadge>
                        <StatusBadge variant="success">Đã lập chỉ mục: {idx.indexed}</StatusBadge>
                        <StatusBadge variant="info">Chưa hoàn tất: {idx.pending}</StatusBadge>
                        <StatusBadge variant={idx.failed > 0 ? 'danger' : 'neutral'}>Có lỗi: {idx.failed}</StatusBadge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 text-base font-semibold text-foreground">Lập chỉ mục lại</h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Chọn tài liệu hoặc môn cần xử lý. Tiến trình nền sẽ xử lý các tài liệu hợp lệ; có thể theo dõi số lượng ở trên.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
            <FormField label="Loại tài liệu">
              <Select value={scope} onValueChange={(v) => setScope(v as 'personal' | 'shared')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="tw-scope">
                  <SelectItem value="shared">Chia sẻ</SelectItem>
                  <SelectItem value="personal">Cá nhân</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Phạm vi">
              <Select value={target} onValueChange={(v) => setTarget(v as 'documentId' | 'conceptId')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="tw-scope">
                  <SelectItem value="documentId">Một tài liệu</SelectItem>
                  <SelectItem value="conceptId">Một môn</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={target === 'documentId' ? 'Mã tài liệu' : 'Mã môn'}>
              <Input
                value={targetId}
                onChange={(event) => setTargetId(event.target.value)}
                placeholder="ObjectId gồm 24 ký tự"
              />
            </FormField>
            <Button
              type="button"
              disabled={!validId(targetId) || reindex.isPending || service.data?.mode !== 'live' || !service.data.documentAnalysisEnabled}
              onClick={() => reindex.mutate()}
            >
              <RefreshCw className="h-4 w-4" /> Yêu cầu lập chỉ mục lại
            </Button>
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <h2 className="text-base font-semibold text-foreground">Báo cáo câu trả lời AI sai hoặc không phù hợp</h2>
            <Tabs
              value={reportStatus}
              onValueChange={(v) => {
                setReportStatus(v as 'open' | 'resolved');
                setPage(1);
              }}
            >
              <TabsList>
                <TabsTrigger value="open">Chưa xử lý</TabsTrigger>
                <TabsTrigger value="resolved">Đã xử lý</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {reports.isPending && <p className="text-sm text-muted-foreground">Đang tải báo cáo…</p>}
          {reports.isError && <p className="text-sm text-danger">Không tải được báo cáo.</p>}
          {reports.data?.data.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">Không có báo cáo trong nhóm này.</p>
          )}
          <div className="space-y-3">
            {reports.data?.data.map((item) => (
              <div key={item._id} className="rounded-control border border-border bg-muted/20 p-4 text-sm">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge variant="info">{item.kind}</StatusBadge>
                  <span className="text-xs text-muted-foreground">{dateTime(item.reportedAt)}</span>
                </div>
                <p>
                  <strong>Lý do:</strong> {item.reportReason}
                </p>
                <p className="mt-1">
                  <strong>Câu hỏi:</strong> {item.prompt}
                </p>
                <p className="mt-1 whitespace-pre-wrap">
                  <strong>Câu trả lời:</strong> {item.response}
                </p>
                {item.reportStatus === 'resolved' ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Đã xử lý: {item.resolutionNote || 'Không có ghi chú'}
                  </p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Input
                      className="min-w-64 flex-1 bg-card"
                      placeholder="Ghi chú cách xử lý"
                      maxLength={1000}
                      value={notes[item._id] ?? ''}
                      onChange={(event) => setNotes((current) => ({ ...current, [item._id]: event.target.value }))}
                    />
                    <Button
                      type="button"
                      disabled={!notes[item._id]?.trim() || resolve.isPending}
                      onClick={() => resolve.mutate({ id: item._id, note: notes[item._id].trim() })}
                    >
                      <CheckCircle2 className="h-4 w-4" /> Đánh dấu đã xử lý
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-end gap-3 text-sm">
            <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Trước
            </Button>
            <span className="text-muted-foreground">
              Trang {page} / {reports.data?.meta?.totalPages || 1}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= (reports.data?.meta?.totalPages || 1)}
              onClick={() => setPage(page + 1)}
            >
              Sau
            </Button>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
