import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { listSessions, revokeSession } from '@/services/account/account.profile.api';
import { accountKeys } from '@/services/account/queryKeys';

export function SessionsSection() {
  const sessions = useQuery({ queryKey: accountKeys.sessions, queryFn: listSessions });
  const revoke = useMutation({ mutationFn: revokeSession, onSuccess: () => sessions.refetch() });

  return (
    <section className="space-y-3 border-t border-border pt-6">
      <h2 className="text-lg font-semibold">Phiên đăng nhập</h2>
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
            </div>
            {!session.current && (
              <Button type="button" variant="outline" disabled={revoke.isPending} onClick={() => revoke.mutate(session.id)}>
                Thu hồi phiên
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
