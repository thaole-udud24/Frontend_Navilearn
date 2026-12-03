import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { AlertTriangle, Bot, Database, Flag, RefreshCw } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { StatCard } from '@/components/StatCard';
import { DataTablePage } from '@/components/DataTablePage';
import { Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { EmptyValue } from '@/components/DetailView';
import type { ApiError } from '@/services/apiError';
import { getAiAssistAdminOverview } from '@/services/ai-assist';
import type { AiAssistAdminOverview } from '@/services/ai-assist/types';

const KIND_LABEL: Record<string, string> = {
  generate_question: 'Sinh câu hỏi (admin)',
  practice_question: 'Sinh câu hỏi luyện tập',
  grade_essay: 'Chấm tự luận',
  essay_feedback: 'Nhận xét tự luận',
  qa: 'Hỏi đáp',
  explain_wrong: 'Giải thích câu sai',
  generate_plan: 'Sinh lộ trình học',
  generate_concept: 'Sinh khái niệm kiến thức',
  generate_template: 'Sinh lộ trình mẫu',
};

function formatUptime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h} giờ ${m} phút`;
  return `${m} phút`;
}

export default function AdminMonitoringItemsPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  const [overview, setOverview] = useState<AiAssistAdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setOverview(await getAiAssistAdminOverview());
    } catch (err) {
      toast.error((err as ApiError)?.message || 'Không thể tải dữ liệu giám sát');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const recentColumns = useMemo<ColumnDef<AiAssistAdminOverview['aiRequests']['recent'][number]>[]>(
    () => [
      {
        id: 'kind',
        header: 'Loại',
        accessorFn: (r) => KIND_LABEL[r.kind] ?? r.kind,
        size: 200,
      },
      {
        id: 'owner',
        header: 'Người yêu cầu',
        accessorFn: (r) => r.owner?.fullName || r.owner?.email || 'Chưa có',
        size: 200,
        cell: ({ row }) => {
          const label = row.original.owner?.fullName || row.original.owner?.email;
          return label ? <span className="text-muted-foreground">{label}</span> : <EmptyValue />;
        },
      },
      {
        id: 'status',
        header: 'Trạng thái',
        accessorFn: (r) => (r.reported ? 'Bị báo lỗi' : r.valid ? 'Hợp lệ' : 'Không hợp lệ'),
        size: 140,
        cell: ({ row }) => {
          const item = row.original;
          if (item.reported) return <StatusBadge variant="danger">Bị báo lỗi</StatusBadge>;
          if (item.valid) return <StatusBadge variant="success">Hợp lệ</StatusBadge>;
          return <StatusBadge variant="warning">Không hợp lệ</StatusBadge>;
        },
      },
      {
        id: 'createdAt',
        accessorKey: 'createdAt',
        header: 'Thời gian',
        size: 180,
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {new Date(row.original.createdAt).toLocaleString('vi-VN')}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <AppShell
      menu={adminMenu}
      title="Giám sát"
      breadcrumb={['Trang chủ', 'Vận hành hệ thống', 'Giám sát']}
      userName={user?.fullName ?? ''}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Giám sát</h1>
          <p className="text-sm text-muted-foreground">
            Dữ liệu thực từ nhật ký yêu cầu AI và tình trạng hệ thống — không có hàng đợi tác vụ nền hay
            biểu đồ tải vì hệ thống hiện chưa có các thành phần đó.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} /> Làm mới
        </Button>
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Bot}
          label="Yêu cầu AI (24h)"
          value={overview?.aiRequests.totalLast24h ?? 0}
          tone="blue"
        />
        <StatCard
          icon={AlertTriangle}
          label="AI sinh không hợp lệ (24h)"
          value={overview?.aiRequests.invalidLast24h ?? 0}
          tone="amber"
        />
        <StatCard
          icon={Flag}
          label="Bị người học báo lỗi (24h)"
          value={overview?.aiRequests.reportedLast24h ?? 0}
          tone="blush"
        />
      </div>

      <Card className="mb-4">
        <CardTitle className="mb-3">Tình trạng hệ thống</CardTitle>
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="flex items-center justify-between rounded-control border border-border bg-muted/20 px-3 py-2.5">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Database className="h-4 w-4" /> Cơ sở dữ liệu
            </span>
            {overview ? (
              <StatusBadge variant={overview.health.dbConnected ? 'success' : 'danger'}>
                {overview.health.dbConnected ? 'Đã kết nối' : `Mất kết nối (${overview.health.dbState})`}
              </StatusBadge>
            ) : (
              '—'
            )}
          </div>
          <div className="flex items-center justify-between rounded-control border border-border bg-muted/20 px-3 py-2.5">
            <span className="text-muted-foreground">Thời gian hoạt động</span>
            <span className="font-medium text-foreground">
              {overview ? formatUptime(overview.health.uptimeSec) : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-control border border-border bg-muted/20 px-3 py-2.5">
            <span className="text-muted-foreground">Giới hạn ({overview?.rateLimit.scope ?? '—'})</span>
            <span className="font-medium text-foreground">
              {overview
                ? `${overview.rateLimit.max} lần / ${Math.round(overview.rateLimit.windowMs / 60000)} phút`
                : '—'}
            </span>
          </div>
        </div>
      </Card>

      <h2 className="mb-2 text-base font-semibold text-foreground">Yêu cầu AI gần đây</h2>
      <DataTablePage<AiAssistAdminOverview['aiRequests']['recent'][number]>
        columns={recentColumns}
        data={overview?.aiRequests.recent ?? []}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm theo loại yêu cầu hoặc người yêu cầu…"
        emptyLabel={loading ? 'Đang tải...' : 'Chưa có yêu cầu AI nào'}
      />
    </AppShell>
  );
}
