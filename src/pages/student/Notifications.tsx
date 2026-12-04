import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Bell, CheckCheck, ExternalLink, Settings as SettingsIcon } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { DataTablePage } from '@/components/DataTablePage';
import type { RowAction } from '@/components/DataTablePage/types';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { resolveNotificationLink } from '@/utils/notificationLink';
import {
  listNotificationItems,
  markAllNotificationsRead,
  markNotificationRead,
  notificationItemKeys,
} from '@/services/notification';
import type { NotificationCategory, NotificationItem } from '@/services/notification/types';

type FilterKey = 'all' | 'unread' | NotificationCategory;

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'unread', label: 'Chưa đọc' },
  { key: 'hoc_tap', label: 'Học tập' },
  { key: 'he_thong', label: 'Hệ thống' },
];

const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  hoc_tap: 'Học tập',
  he_thong: 'Hệ thống',
};

function relativeTime(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return `${Math.floor(hours / 24)} ngày trước`;
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [filter, setFilter] = useState<FilterKey>('all');

  const filters = {
    limit: 200,
    ...(filter === 'unread' ? { read: false } : {}),
    ...(filter === 'hoc_tap' || filter === 'he_thong' ? { category: filter } : {}),
  };

  const { data } = useQuery({
    queryKey: notificationItemKeys.list(filters),
    queryFn: () => listNotificationItems(filters),
  });
  const items = data?.data ?? [];

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationItemKeys.all }),
  });

  const readMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationItemKeys.all }),
  });

  const columns = useMemo<ColumnDef<NotificationItem>[]>(
    () => [
      {
        id: 'title',
        accessorKey: 'title',
        header: 'Thông báo',
        size: 360,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-start gap-2.5">
              <Bell
                className={cn(
                  'mt-0.5 h-4 w-4 shrink-0',
                  item.read ? 'text-muted-foreground' : 'text-primary',
                )}
              />
              <div className="min-w-0">
                <p className={cn('text-sm text-foreground', !item.read && 'font-semibold')}>
                  {item.title}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.content}</p>
              </div>
            </div>
          );
        },
      },
      {
        id: 'category',
        accessorKey: 'category',
        header: 'Phân loại',
        size: 120,
        cell: ({ row }) => (
          <StatusBadge variant="neutral">
            {CATEGORY_LABEL[row.original.category] ?? row.original.category}
          </StatusBadge>
        ),
      },
      {
        id: 'read',
        accessorKey: 'read',
        header: 'Trạng thái',
        size: 130,
        cell: ({ row }) => (
          <StatusBadge variant={row.original.read ? 'neutral' : 'info'}>
            {row.original.read ? 'Đã đọc' : 'Chưa đọc'}
          </StatusBadge>
        ),
      },
      {
        id: 'createdAt',
        accessorKey: 'createdAt',
        header: 'Thời gian',
        size: 150,
        cell: ({ row }) => (
          <span
            className="text-xs text-muted-foreground"
            title={new Date(row.original.createdAt).toLocaleString('vi-VN')}
          >
            {relativeTime(row.original.createdAt)}
          </span>
        ),
      },
    ],
    [],
  );

  const rowActions = useMemo<RowAction<NotificationItem>[]>(
    () => [
      {
        key: 'open',
        label: 'Mở liên kết',
        icon: <ExternalLink className="h-4 w-4" />,
        hidden: (r) => !resolveNotificationLink(r.link, user?.role),
        onSelect: (item) => {
          if (!item.read) readMutation.mutate(item._id);
          const target = resolveNotificationLink(item.link, user?.role);
          if (target) navigate(target);
        },
      },
      {
        key: 'mark-read',
        label: 'Đánh dấu đã đọc',
        icon: <CheckCheck className="h-4 w-4" />,
        hidden: (r) => r.read,
        onSelect: (item) => readMutation.mutate(item._id),
      },
    ],
    [navigate, readMutation, user?.role],
  );

  return (
    <AppShell
      menu={studentMenu}
      title="Thông báo"
      breadcrumb={['Trang chủ', 'Thông báo']}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-foreground">Thông báo</h1>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
          >
            <CheckCheck className="h-4 w-4" /> Đánh dấu đã đọc tất cả
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => navigate(PATHS.student.settings)}>
            <SettingsIcon className="h-4 w-4" /> Cài đặt
          </Button>
        </div>
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as FilterKey)} className="mb-3">
        <TabsList className="h-auto w-full flex-wrap justify-start overflow-x-auto p-1 sm:w-auto">
          {FILTERS.map((f) => (
            <TabsTrigger key={f.key} value={f.key}>
              {f.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <DataTablePage<NotificationItem>
        columns={columns}
        data={items}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm theo tiêu đề hoặc nội dung thông báo…"
        emptyLabel="Bạn chưa có thông báo nào"
        rowActions={rowActions}
        bulkActions={[
          {
            key: 'mark-selected-read',
            label: 'Đánh dấu đã đọc',
            onSelect: async (rows) => {
              const unread = rows.filter((r) => !r.read);
              await Promise.all(unread.map((r) => markNotificationRead(r._id)));
              queryClient.invalidateQueries({ queryKey: notificationItemKeys.all });
            },
          },
        ]}
      />
    </AppShell>
  );
}
