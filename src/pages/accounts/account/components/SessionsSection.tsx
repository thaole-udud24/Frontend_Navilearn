import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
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

  return (
    <section className="space-y-3 border-t border-border pt-6">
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
    </section>
  );
}
