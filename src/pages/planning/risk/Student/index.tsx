import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { AlertTriangle, BellOff, CalendarClock, Check, Clock3, TrendingDown } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { DataTablePage } from '@/components/DataTablePage';
import type { RowAction } from '@/components/DataTablePage/types';
import { StatusBadge } from '@/components/StatusBadge';
import type { ApiError } from '@/services/apiError';
import { dismissRiskWarning, listRiskWarnings } from '@/services/risk';
import { riskWarningKeys } from '@/services/risk/queryKeys';
import type { RiskSeverity, RiskWarning, RiskWarningType } from '@/services/risk/types';
import { replan } from '@/services/adaptive';

const SEVERITY_LABEL: Record<RiskSeverity, string> = {
  cao: 'Cao',
  trung_binh: 'Trung bình',
  thap: 'Thấp',
};

const SEVERITY_VARIANT: Record<RiskSeverity, 'danger' | 'warning' | 'neutral'> = {
  cao: 'danger',
  trung_binh: 'warning',
  thap: 'neutral',
};

const TYPE_LABEL: Record<RiskWarningType, string> = {
  schedule: 'Trễ tiến độ',
  mastery: 'Mastery yếu',
  decay: 'Nguy cơ quên',
};

const TYPE_ICON: Record<RiskWarningType, typeof AlertTriangle> = {
  schedule: AlertTriangle,
  mastery: TrendingDown,
  decay: Clock3,
};

export default function StudentRiskWarningsPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data: warnings = [] } = useQuery({
    queryKey: riskWarningKeys.list(),
    queryFn: listRiskWarnings,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: riskWarningKeys.all });

  const replanMutation = useMutation({
    mutationFn: (planId: string) => replan(planId),
    onSuccess: ({ reason }) => {
      toast.success(`Đã đề xuất xếp lại lịch — ${reason}`);
      invalidate();
    },
    onError: (err) => toast.error((err as ApiError).message || 'Xếp lại lịch thất bại'),
  });

  const dismissMutation = useMutation({
    mutationFn: dismissRiskWarning,
    onSuccess: (_data, { action }) => {
      toast.success(action === 'snooze' ? 'Sẽ nhắc lại sau' : 'Đã giữ nguyên lộ trình');
      invalidate();
    },
    onError: (err) => toast.error((err as ApiError).message || 'Thao tác thất bại'),
  });

  const columns = useMemo<ColumnDef<RiskWarning>[]>(
    () => [
      {
        id: 'title',
        accessorKey: 'title',
        header: 'Cảnh báo',
        size: 360,
        cell: ({ row }) => {
          const w = row.original;
          const Icon = TYPE_ICON[w.type];
          return (
            <div className="flex items-start gap-2.5">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <div className="min-w-0">
                <p className="font-semibold text-foreground">{w.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{w.reason}</p>
              </div>
            </div>
          );
        },
      },
      {
        id: 'type',
        accessorKey: 'type',
        header: 'Loại',
        size: 140,
        cell: ({ row }) => (
          <StatusBadge variant="neutral">{TYPE_LABEL[row.original.type] ?? row.original.type}</StatusBadge>
        ),
      },
      {
        id: 'severity',
        accessorKey: 'severity',
        header: 'Mức độ',
        size: 120,
        cell: ({ row }) => (
          <StatusBadge variant={SEVERITY_VARIANT[row.original.severity]}>
            {SEVERITY_LABEL[row.original.severity]}
          </StatusBadge>
        ),
      },
    ],
    [],
  );

  const rowActions = useMemo<RowAction<RiskWarning>[]>(
    () => [
      {
        key: 'replan',
        label: 'Điều chỉnh lộ trình',
        icon: <CalendarClock className="h-4 w-4" />,
        hidden: (w) => !(w.actions.includes('replan') && w.planId),
        onSelect: (w) => {
          if (w.planId) replanMutation.mutate(w.planId);
        },
      },
      {
        key: 'keep',
        label: 'Giữ nguyên',
        icon: <Check className="h-4 w-4" />,
        hidden: (w) => !w.actions.includes('keep'),
        onSelect: (w) => dismissMutation.mutate({ key: w.key, action: 'keep' }),
      },
      {
        key: 'snooze',
        label: 'Nhắc tôi sau',
        icon: <BellOff className="h-4 w-4" />,
        hidden: (w) => !w.actions.includes('snooze'),
        onSelect: (w) => dismissMutation.mutate({ key: w.key, action: 'snooze' }),
      },
    ],
    [dismissMutation, replanMutation],
  );

  return (
    <AppShell
      menu={studentMenu}
      title="Cảnh báo rủi ro"
      breadcrumb={['Trang chủ', 'Cảnh báo rủi ro']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-4">
        <h1 className="text-xl font-bold text-foreground">Cảnh báo rủi ro</h1>
        <p className="text-sm text-muted-foreground">
          Hệ thống tự phát hiện rủi ro trễ hạn, mastery yếu và nguy cơ quên kiến thức dựa trên ngưỡng Admin
          cấu hình, kèm lý do và hành động đề xuất. Bạn chọn hành động — lộ trình không tự động thay đổi.
        </p>
      </div>

      <DataTablePage<RiskWarning>
        columns={columns}
        data={warnings}
        getRowId={(r) => r.key}
        searchPlaceholder="Tìm theo tên cảnh báo hoặc lý do…"
        emptyLabel="Chưa có cảnh báo rủi ro nào — mọi mục tiêu đang bám sát kế hoạch."
        rowActions={rowActions}
      />
    </AppShell>
  );
}
