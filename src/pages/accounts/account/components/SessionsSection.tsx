import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { listSessions, revokeOtherSessions, revokeSession } from '@/services/account/account.profile.api';
import type { LoginSession } from '@/services/account/account.profile.types';
import { accountKeys } from '@/services/account/queryKeys';

export function SessionsSection() {
  const sessions = useQuery({ queryKey: accountKeys.sessions, queryFn: listSessions });
  const [selected, setSelected] = useState<LoginSession | 'all' | null>(null);
  const revoke = useMutation({
    mutationFn: (session: LoginSession | 'all') => session === 'all' ? revokeOtherSessions() : revokeSession(session.id),
    onSuccess: () => {
      toast.success('Đã đăng xuất phiên đăng nhập đã chọn');
      return sessions.refetch();
    },
  });
  const hasOtherSessions = sessions.data?.some((session) => !session.current);
  const lastLoginAt = sessions.data?.reduce<string | null>(
    (latest, s) => (!latest || s.lastUsedAt > latest ? s.lastUsedAt : latest),
    null,
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Phiên đăng nhập</h2>
          <Button type="button" variant="outline" disabled={!hasOtherSessions || revoke.isPending}
            onClick={() => setSelected('all')}>Đăng xuất tất cả phiên khác</Button>
        </div>
        {sessions.isLoading && <p role="status">Đang tải phiên đăng nhập…</p>}
        {sessions.isError && <p role="alert">Không tải được phiên đăng nhập.</p>}
        {revoke.isError && <p role="alert">Không thu hồi được phiên đăng nhập. Vui lòng thử lại.</p>}
        {sessions.data?.length === 0 && <p>Không có phiên đăng nhập nào.</p>}
        <ul className="space-y-2">
          {sessions.data?.map((session) => (
            <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-border p-3">
              <div className="min-w-0 break-words">
                <p>{session.userAgent || 'Thiết bị không xác định'}</p>
                <p className="text-sm text-muted-foreground">
                  {session.current ? 'Phiên hiện tại · ' : ''}
                  {new Date(session.lastUsedAt).toLocaleString('vi-VN')}
                </p>
                {session.ip && <p className="text-sm text-muted-foreground">{session.ip}</p>}
              </div>
              {!session.current && (
                <Button type="button" variant="outline" disabled={revoke.isPending} onClick={() => setSelected(session)}>
                  Thu hồi phiên
                </Button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <aside className="h-fit rounded-card border border-border bg-card p-4 shadow-card">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <MapPin className="h-4 w-4 text-primary" />
          Tóm tắt phiên
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">Cập nhật theo thời gian thực</p>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Thiết bị đang hoạt động</dt>
            <dd className="font-semibold">{sessions.data?.length ?? 0} phiên</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Đăng nhập gần nhất</dt>
            <dd className="font-semibold">{lastLoginAt ? new Date(lastLoginAt).toLocaleDateString('vi-VN') : '—'}</dd>
          </div>
        </dl>
      </aside>

      <ConfirmDialog
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected === 'all' ? 'Đăng xuất tất cả phiên khác?' : 'Thu hồi phiên đăng nhập?'}
        description={selected === 'all'
          ? 'Các thiết bị khác sẽ phải đăng nhập lại. Phiên hiện tại vẫn được giữ.'
          : `Thiết bị ${selected?.userAgent || 'được chọn'} sẽ phải đăng nhập lại.`}
        confirmLabel="Đăng xuất"
        onConfirm={() => selected && revoke.mutate(selected)}
      />
    </div>
  );
}
