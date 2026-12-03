import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import type { ApiError } from '@/services/apiError';
import { History, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { FormDialogFooter, FormDialogTitle, FormField } from '@/components/DialogForm';
import { BusinessRuleDialog } from './components/BusinessRuleDialog';
import { CATEGORY_LABEL, formatRuleValue } from './components/businessRuleDialogConfig';
import { EmptyValue } from '@/components/DetailView';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DataTablePage, ClampLine } from '@/components/DataTablePage';
import { toLabeledOptions } from '@/constants/enumLabels';
import { StatusBadge } from '@/components/StatusBadge';
import {
  listBusinessRules,
  resetBusinessRule,
  removeBusinessRule,
  exportBusinessRules,
  getBusinessRuleHistory,
} from '@/services/business-rule';
import type { BusinessRule, RuleCategory, RuleHistoryEntry } from '@/services/business-rule/types';

function ResetRuleDialog({
  rule,
  onClose,
  onSaved,
}: {
  rule: BusinessRule | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [reason, setReason] = useState('');

  const submit = async () => {
    if (!rule) return;
    try {
      await resetBusinessRule(rule._id, {
        reason: reason.trim() || 'Khôi phục về giá trị mặc định của hệ thống',
      });
      toast.success(`Đã khôi phục quy tắc ${rule.ruleCode} về mặc định`);
      onSaved();
      onClose();
    } catch (err) {
      toast.error((err as ApiError)?.message || 'Khôi phục thất bại');
    }
  };

  return (
    <Dialog
      open={!!rule}
      onOpenChange={(v) => {
        if (v) setReason('');
        if (!v) onClose();
      }}
    >
      <DialogContent size="md" className="tw-scope">
        <DialogHeader>
          <FormDialogTitle icon={RotateCcw}>Khôi phục Quy tắc nghiệp vụ về mặc định</FormDialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-2 text-sm">
          <p>
            Bạn có chắc chắn muốn đưa quy tắc{' '}
            <strong className="font-mono text-primary">{rule?.ruleCode}</strong> về giá trị mặc định:
          </p>
          <div className="rounded-control border border-border bg-muted p-3 font-mono text-sm">
            {rule ? formatRuleValue(rule.defaultValue) : ''} {rule?.unit}
          </div>
          <FormField label="Lý do khôi phục">
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="vd: Hết đợt thử nghiệm…"
            />
          </FormField>
        </div>
        <FormDialogFooter onCancel={onClose} submitLabel="Khôi phục mặc định" onSubmit={submit} />
      </DialogContent>
    </Dialog>
  );
}

function HistoryDialog({ rule, onClose }: { rule: BusinessRule | null; onClose: () => void }) {
  const [list, setList] = useState<RuleHistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const ruleId = rule?._id;

  useEffect(() => {
    if (!ruleId) return;
    let cancelled = false;
    setList([]);
    setLoadError('');
    setLoading(true);

    const load = async () => {
      try {
        const history = await getBusinessRuleHistory(ruleId);
        if (!cancelled) setList(history);
      } catch (err) {
        if (!cancelled) setLoadError((err as ApiError)?.message || 'Không thể lấy lịch sử thay đổi');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [ruleId]);

  if (!rule) return null;

  return (
    <RecordFormDialog onClose={onClose} mode="view" entityName="Lịch sử quy tắc nghiệp vụ">
        <p className="text-sm text-muted-foreground">{rule?.ruleCode}</p>
        <div className="max-h-[380px] overflow-y-auto py-2">
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Đang tải lịch sử...</p>
          ) : loadError ? (
            <p role="alert" className="py-6 text-center text-sm text-danger">{loadError}</p>
          ) : list.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Quy tắc này vẫn đang ở giá trị nguyên bản, chưa có thay đổi nào.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {list.map((h, i) => (
                <div
                  key={i}
                  className="flex flex-col gap-1.5 rounded-control border border-border bg-card p-3 text-xs"
                >
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>
                      Người sửa:{' '}
                      <strong className="text-foreground">{h.changedBy?.fullName || 'Quản trị viên'}</strong>
                    </span>
                    <span>{new Date(h.changedAt).toLocaleString('vi-VN')}</span>
                  </div>
                  <div className="my-1 flex items-center gap-2 font-mono">
                    <span className="rounded bg-danger/10 px-1.5 py-0.5 text-danger line-through">
                      {formatRuleValue(h.oldValue)}
                    </span>
                    <span>→</span>
                    <span className="rounded bg-success/10 px-1.5 py-0.5 font-bold text-success">
                      {formatRuleValue(h.newValue)}
                    </span>
                  </div>
                  <p className="italic text-muted-foreground">Lý do: &quot;{h.reason}&quot;</p>
                </div>
              ))}
            </div>
          )}
        </div>
    </RecordFormDialog>
  );
}

export default function BusinessRuleAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [tableKey, setTableKey] = useState(0);
  const [viewingRule, setViewingRule] = useState<BusinessRule | null>(null);
  const [editingRule, setEditingRule] = useState<BusinessRule | null>(null);
  const [resettingRule, setResettingRule] = useState<BusinessRule | null>(null);
  const [historyRule, setHistoryRule] = useState<BusinessRule | null>(null);
  const [deletingRule, setDeletingRule] = useState<BusinessRule | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const reload = () => setTableKey((k) => k + 1);

  const handleExport = async () => {
    try {
      const blob = await exportBusinessRules();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `navilearn-business-rules-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success('Đã xuất danh mục quy tắc thành công');
    } catch (err) {
      toast.error((err as ApiError)?.message || 'Xuất danh mục quy tắc thất bại');
    }
  };

  const handleDelete = async () => {
    if (!deletingRule) return;
    try {
      await removeBusinessRule(deletingRule._id);
      toast.success(`Đã xoá quy tắc ${deletingRule.ruleCode}`);
      reload();
    } catch (err) {
      toast.error((err as ApiError)?.message || 'Xoá quy tắc thất bại');
    } finally {
      setDeletingRule(null);
    }
  };

  const columns: ColumnDef<BusinessRule>[] = [
    {
      accessorKey: 'ruleCode',
      header: 'Mã quy tắc',
      size: 180,
      minSize: 140,
      meta: { enableColumnSearch: true },
      cell: ({ getValue }) => (
        <span className="font-mono text-xs font-bold text-primary">{getValue<string>()}</span>
      ),
    },
    {
      accessorKey: 'name',
      header: 'Tên quy tắc',
      size: 240,
      cell: ({ getValue }) => <ClampLine text={getValue<string>()} />,
    },
    {
      accessorKey: 'category',
      header: 'Nhóm',
      size: 220,
      meta: { filterOptions: toLabeledOptions(Object.keys(CATEGORY_LABEL), CATEGORY_LABEL) },
      cell: ({ getValue }) => (
        <StatusBadge variant="info">{CATEGORY_LABEL[getValue<RuleCategory>()]}</StatusBadge>
      ),
    },
    {
      accessorKey: 'description',
      header: 'Mô tả',
      size: 260,
      cell: ({ getValue }) => {
        const v = getValue<string>();
        return v?.trim() ? <ClampLine text={v} /> : <EmptyValue />;
      },
    },
    {
      id: 'value',
      header: 'Giá trị hiện hành',
      size: 220,
      cell: ({ row }) => <span className="block max-w-64 truncate font-mono text-sm" title={formatRuleValue(row.original.value)}>{formatRuleValue(row.original.value)}</span>,
    },
    {
      id: 'state',
      header: 'Trạng thái',
      size: 140,
      cell: ({ row }) =>
        JSON.stringify(row.original.value) !== JSON.stringify(row.original.defaultValue) ? (
          <StatusBadge variant="warning">Đã tùy biến</StatusBadge>
        ) : (
          <StatusBadge variant="success">Mặc định</StatusBadge>
        ),
    },
  ];

  return (
    <AppShell
      menu={adminMenu}
      title="Quy tắc nghiệp vụ"
      breadcrumb={['Trang chủ', 'Vận hành hệ thống', 'Quy tắc nghiệp vụ']}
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
        <h1 className="text-xl font-bold text-foreground">Quy tắc nghiệp vụ</h1>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Thêm mới
        </Button>
      </div>
      <DataTablePage<BusinessRule>
        key={tableKey}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm mã hoặc tên quy tắc…"
        emptyLabel="Không có quy tắc nào"
        fetcher={async ({ page, pageSize, search }) => {
          const res = await listBusinessRules({ page, limit: pageSize, search: search || undefined });
          return { data: res.data, total: res.meta?.total ?? res.data.length };
        }}
        toolbarActions={[
          { key: 'create', label: 'Tạo quy tắc mới', onSelect: () => setCreateOpen(true) },
          { key: 'export', label: 'Xuất CSV', onSelect: handleExport },
        ]}
        rowActions={[
          { key: 'view', label: 'Xem chi tiết', onSelect: (row) => setViewingRule(row) },
          { key: 'edit', label: 'Chỉnh sửa', icon: <Pencil />, onSelect: (row) => setEditingRule(row) },
          { key: 'history', label: 'Xem lịch sử', icon: <History />, onSelect: (row) => setHistoryRule(row) },
          {
            key: 'reset',
            label: 'Khôi phục mặc định',
            icon: <RotateCcw />,
            hidden: (row) => JSON.stringify(row.value) === JSON.stringify(row.defaultValue),
            onSelect: (row) => setResettingRule(row),
          },
          {
            key: 'delete',
            label: 'Xoá quy tắc',
            icon: <Trash2 />,
            danger: true,
            onSelect: (row) => setDeletingRule(row),
          },
        ]}
      />

      {createOpen && <BusinessRuleDialog mode="create" rule={null} onClose={() => setCreateOpen(false)} onSaved={reload} />}
      <BusinessRuleDialog mode="view" rule={viewingRule} onClose={() => setViewingRule(null)} onSaved={reload} />
      <BusinessRuleDialog mode="edit" rule={editingRule} onClose={() => setEditingRule(null)} onSaved={reload} />
      <ResetRuleDialog rule={resettingRule} onClose={() => setResettingRule(null)} onSaved={reload} />
      <HistoryDialog rule={historyRule} onClose={() => setHistoryRule(null)} />
      <ConfirmDialog
        open={!!deletingRule}
        onOpenChange={(v) => !v && setDeletingRule(null)}
        title="Xoá quy tắc nghiệp vụ?"
        description={`Quy tắc ${deletingRule?.ruleCode ?? ''} sẽ bị xoá khỏi danh sách. Hành động này không thể hoàn tác.`}
        onConfirm={handleDelete}
      />
    </AppShell>
  );
}
