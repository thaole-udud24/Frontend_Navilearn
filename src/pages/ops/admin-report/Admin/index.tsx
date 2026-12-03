import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DetailFieldValue, FormField } from '@/components/DialogForm';
import { RecordFormDialog } from '@/components/RecordFormDialog';
import { ClampLine, DataTablePage } from '@/components/DataTablePage';
import { StatusBadge } from '@/components/StatusBadge';
import { EmptyValue } from '@/components/DetailView';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  listAdminReportItems,
  respondAdminReportItem,
  updateAdminReportItemStatus,
} from '@/services/admin-report';
import type { AdminReportIssueType, AdminReportItem, AdminReportItemStatus } from '@/services/admin-report/types';
import { assetUrl } from '@/utils/assetUrl';

const STATUS_LABEL: Record<AdminReportItemStatus, string> = {
  open: 'Mới',
  in_progress: 'Đang xử lý',
  resolved: 'Đã xong',
};

// N11: "Loại sự cố" — mirrors the student-side submission form (Student/index.tsx).
const ISSUE_TYPE_LABEL: Record<AdminReportIssueType, string> = {
  question_error: 'Câu hỏi sai',
  display_bug: 'Lỗi hiển thị',
  system_error: 'Lỗi hệ thống',
  other: 'Khác',
};

const FILTERS: { key: AdminReportItemStatus | 'all'; label: string }[] = [
  { key: 'open', label: 'Mới' },
  { key: 'in_progress', label: 'Đang xử lý' },
  { key: 'resolved', label: 'Đã xong' },
  { key: 'all', label: 'Tất cả' },
];

function ownerEmail(owner: AdminReportItem['owner']): string {
  return typeof owner === 'string' ? owner : owner.email;
}

/**
 * B10 — real admin triage for AdminReportItem ("Sự cố từ sinh viên"), the same module students
 * submit to via "Báo cáo sự cố" (admin-report.model.js). Reply + status change both hit real
 * endpoints: respond() writes adminResponse/respondedBy/respondedAt, and the student sees the
 * reply back on their own report (no separate thread).
 */
export default function AdminReportItemsAdminPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [statusFilter, setStatusFilter] = useState<AdminReportItemStatus | 'all'>('open');
  const [tableKey, setTableKey] = useState(0);
  const [selected, setSelected] = useState<AdminReportItem | null>(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const reload = () => setTableKey((k) => k + 1);

  const sendReply = async () => {
    if (!selected || !reply.trim()) return;
    setSending(true);
    try {
      const updated = await respondAdminReportItem(selected._id, reply.trim());
      toast.success('Đã gửi phản hồi cho sinh viên');
      setSelected(updated);
      setReply('');
      reload();
    } catch {
      toast.error('Gửi phản hồi thất bại, vui lòng thử lại');
    } finally {
      setSending(false);
    }
  };

  const closeTicket = async () => {
    if (!selected) return;
    const updated = await updateAdminReportItemStatus(selected._id, 'resolved');
    toast.success('Đã đóng yêu cầu');
    setSelected(updated);
    reload();
  };

  const columns: ColumnDef<AdminReportItem>[] = [
    {
      id: 'code',
      header: 'Mã',
      cell: ({ row }) => row.original._id.slice(-6).toUpperCase(),
      size: 90,
    },
    {
      accessorKey: 'title',
      header: 'Tiêu đề',
      meta: { enableColumnSearch: true },
      cell: ({ getValue }) => <ClampLine text={getValue<string>()} />,
    },
    {
      id: 'owner',
      header: 'SV',
      cell: ({ row }) => ownerEmail(row.original.owner),
    },
    {
      accessorKey: 'issueType',
      header: 'Loại sự cố',
      cell: ({ getValue }) => ISSUE_TYPE_LABEL[getValue<AdminReportIssueType>()] ?? <EmptyValue label="Không xác định" />,
    },
    {
      accessorKey: 'status',
      header: 'Trạng thái',
      cell: ({ getValue }) => {
        const status = getValue<AdminReportItemStatus>();
        const variant = status === 'resolved' ? 'success' : status === 'in_progress' ? 'info' : 'neutral';
        return <StatusBadge variant={variant}>{STATUS_LABEL[status]}</StatusBadge>;
      },
    },
  ];

  return (
    <AppShell
      menu={adminMenu}
      title="Sự cố từ sinh viên"
      breadcrumb={['Trang chủ', 'Hỗ trợ', 'Sự cố từ sinh viên']}
      userName={user?.fullName ?? ''}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <h1 className="mb-4 text-xl font-bold text-foreground">Hỗ trợ › Sự cố từ sinh viên</h1>

      <Tabs
        value={statusFilter}
        onValueChange={(v) => {
          setStatusFilter(v as AdminReportItemStatus | 'all');
          reload();
        }}
        className="mb-4"
      >
        <TabsList className="h-auto w-full flex-wrap justify-start overflow-x-auto p-1 sm:w-auto">
          {FILTERS.map((f) => (
            <TabsTrigger key={f.key} value={f.key}>
              {f.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <DataTablePage<AdminReportItem>
        key={tableKey}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm theo tiêu đề…"
        emptyLabel="Chưa có báo cáo nào"
        fetcher={async ({ page, pageSize, search }) => {
          // shortcut: BE admin-report list has no text-search param yet — fetch one page (cap
          // 100) and filter/paginate client-side; upgrade to a server `q` param if it grows past that.
          const res = await listAdminReportItems({
            page: 1,
            limit: 100,
            status: statusFilter === 'all' ? undefined : statusFilter,
          });
          const q = search.trim().toLowerCase();
          const filtered = q ? res.data.filter((r) => r.title.toLowerCase().includes(q)) : res.data;
          const start = (page - 1) * pageSize;
          return { data: filtered.slice(start, start + pageSize), total: filtered.length };
        }}
        rowActions={[
          {
            key: 'view',
            label: 'Xem chi tiết',
            icon: <Eye />,
            onSelect: (row: AdminReportItem) => {
              setSelected(row);
              setReply(row.adminResponse ?? '');
            },
          },
        ]}
      />

      {selected && (
        <RecordFormDialog
          entityName="sự cố từ sinh viên"
          mode="view"
          expandable
          onClose={() => setSelected(null)}
        >
          <FormField label="Mã sự cố">
            <DetailFieldValue>{selected._id.slice(-6).toUpperCase()}</DetailFieldValue>
          </FormField>
          <FormField label="Tiêu đề">
            <DetailFieldValue>{selected.title}</DetailFieldValue>
          </FormField>
          <FormField label="Sinh viên">
            <DetailFieldValue>{ownerEmail(selected.owner)}</DetailFieldValue>
          </FormField>
          <FormField label="Ngày gửi">
            <DetailFieldValue>{new Date(selected.createdAt).toLocaleString('vi-VN')}</DetailFieldValue>
          </FormField>
          <FormField label="Loại sự cố">
            <DetailFieldValue>{ISSUE_TYPE_LABEL[selected.issueType]}</DetailFieldValue>
          </FormField>
          <FormField label="Vị trí">
            <DetailFieldValue>{selected.location}</DetailFieldValue>
          </FormField>
          <FormField label="Trạng thái">
            <DetailFieldValue>
              <StatusBadge
                variant={
                  selected.status === 'resolved'
                    ? 'success'
                    : selected.status === 'in_progress'
                      ? 'info'
                      : 'neutral'
                }
              >
                {STATUS_LABEL[selected.status]}
              </StatusBadge>
            </DetailFieldValue>
          </FormField>
          <FormField label="Nội dung">
            <DetailFieldValue>{selected.content}</DetailFieldValue>
          </FormField>
          {selected.attachmentUrl && (
            <FormField label="Ảnh đính kèm">
              <DetailFieldValue>
                <a
                  href={assetUrl(selected.attachmentUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline"
                >
                  Xem ảnh đính kèm
                </a>
              </DetailFieldValue>
            </FormField>
          )}
          {selected.adminResponse && (
            <FormField label="Phản hồi đã gửi">
              <DetailFieldValue className="border-primary/30 bg-primary-soft/40">
                {selected.adminResponse}
              </DetailFieldValue>
            </FormField>
          )}
          <FormField label="Phản hồi">
            <Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Nhập phản hồi" />
            <div className="mt-2 flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={sendReply} disabled={sending || !reply.trim()}>
                Gửi phản hồi
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={closeTicket}
                disabled={selected.status === 'resolved'}
              >
                Đóng yêu cầu
              </Button>
            </div>
          </FormField>
        </RecordFormDialog>
      )}
    </AppShell>
  );
}
