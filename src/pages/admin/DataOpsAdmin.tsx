import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AppShell } from '@/layouts/AppShell';
import { adminMenu } from '@/config/menu.admin';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Input } from '@/components/ui/input';
import { TableScrollArea } from '@/components/DataTablePage/TableScrollArea';
import { toApiError } from '@/services/apiError';
import {
  checkBackupIntegrity, cleanupExpiredBackups, createBackup, getBackupPolicy,
  getExpiredBackupCount, getStorageStats, listBackups, restoreBackup, saveBackupPolicy,
} from '@/services/data-ops';
import type { BackupPolicy, BackupRecord, IntegrityResult, StorageStats } from '@/services/data-ops';

const bytes = (value: number) => `${(value / 1048576).toFixed(2)} MB`;

export default function DataOpsAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [policy, setPolicy] = useState<BackupPolicy | null>(null);
  const [storage, setStorage] = useState<StorageStats | null>(null);
  const [integrity, setIntegrity] = useState<IntegrityResult | null>(null);
  const [restoredDatabase, setRestoredDatabase] = useState('');
  const [restoredUploadDir, setRestoredUploadDir] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<BackupRecord | null>(null);
  const [expiredCount, setExpiredCount] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [backupResult, currentPolicy, currentStorage] = await Promise.all([
        listBackups(page), getBackupPolicy(), getStorageStats(),
      ]);
      setBackups(backupResult.items);
      setTotal(backupResult.meta.total);
      setPolicy(currentPolicy);
      setStorage(currentStorage);
    } catch (error) { toast.error(toApiError(error).message || 'Không tải được dữ liệu sao lưu'); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { void load(); }, [load]);

  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try { await action(); toast.success(success); await load(); }
    catch (error) { toast.error(toApiError(error).message); }
    finally { setBusy(false); }
  };

  const requestCleanup = async () => {
    try { setExpiredCount((await getExpiredBackupCount()).count); }
    catch (error) { toast.error(toApiError(error).message); }
  };

  const confirmCleanup = async () => {
    setBusy(true);
    try { const result = await cleanupExpiredBackups(); toast.success(`Đã dọn ${result.deleted} bản sao hết hạn`); await load(); }
    catch (error) { toast.error(toApiError(error).message); }
    finally { setBusy(false); setExpiredCount(null); }
  };

  const savePolicy = () => {
    if (!policy) return;
    const { retentionDays, systemLogRetentionDays, automaticEnabled, intervalHours } = policy;
    if (!Number.isInteger(retentionDays) || retentionDays < 1 || retentionDays > 3650 ||
      !Number.isInteger(systemLogRetentionDays) || systemLogRetentionDays < 1 || systemLogRetentionDays > 3650 ||
      !Number.isInteger(intervalHours) || intervalHours < 1 || intervalHours > 168) {
      toast.error('Thời hạn lưu và chu kỳ sao lưu không hợp lệ'); return;
    }
    void run(() => saveBackupPolicy({ retentionDays, systemLogRetentionDays, automaticEnabled, intervalHours }), 'Cập nhật chính sách thành công');
  };

  const verify = async () => {
    setBusy(true);
    try { const result = await checkBackupIntegrity(); setIntegrity(result);
      toast[result.backups.every((item) => item.valid) && result.references.every((item) => item.invalidCount === 0) ? 'success' : 'warning']('Đã kiểm tra toàn vẹn dữ liệu'); }
    catch (error) { toast.error(toApiError(error).message); }
    finally { setBusy(false); }
  };

  const restore = (backup: BackupRecord) => setRestoreTarget(backup);

  const confirmRestore = async () => {
    if (!restoreTarget) return;
    setBusy(true);
    try { const result = await restoreBackup(restoreTarget._id); setRestoredDatabase(result.targetDatabase); setRestoredUploadDir(result.targetUploadDir);
      toast.success(`Đã khôi phục vào cơ sở dữ liệu ${result.targetDatabase}, dữ liệu đang dùng không bị ghi đè`); }
    catch (error) { toast.error(toApiError(error).message); }
    finally { setBusy(false); setRestoreTarget(null); }
  };

  return <AppShell menu={adminMenu} title="Sao lưu và lưu giữ" breadcrumb={['Trang chủ', 'Dữ liệu', 'Sao lưu và lưu giữ']}
    userName={user?.fullName ?? ''} roleLabel="Quản trị viên" compactHeader area="admin"
    onLogout={() => { logout(); navigate(PATHS.login); }}>
    <h1 className="mb-4 text-xl font-bold">Sao lưu và lưu giữ dữ liệu</h1>
    <div className="flex flex-col gap-4">
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Bản sao lưu</h2>
          <div className="flex flex-wrap gap-2"><Button type="button" disabled={busy} onClick={() => void run(createBackup, 'Đã tạo bản sao lưu')}>Tạo bản sao</Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void requestCleanup()}>Dọn bản hết hạn</Button>
            <Button type="button" variant="outline" disabled={busy} onClick={verify}>Kiểm tra toàn vẹn</Button></div></div>
        <p className="mb-3 text-xs text-muted-foreground">Bản sao được mã hóa trên máy chủ. Cần cấu hình BACKUP_ENCRYPTION_KEY trước khi tạo hoặc khôi phục.</p>
        <TableScrollArea page={page} label="Bảng sao lưu">
          <table className="w-full text-left text-sm"><thead className="sticky top-0 z-10 bg-card"><tr><th>Ngày tạo</th><th>Trạng thái</th><th>Dung lượng</th><th>Hết hạn</th><th>Toàn vẹn</th><th>Thao tác</th></tr></thead>
          <tbody>{backups.map((backup) => { const checked = integrity?.backups.find((item) => item.id === backup._id);
            return <tr key={backup._id} className="border-t border-border"><td>{new Date(backup.createdAt).toLocaleString('vi-VN')}</td>
              <td>{backup.status}</td><td>{bytes(backup.sizeBytes)}</td><td>{new Date(backup.expiresAt).toLocaleDateString('vi-VN')}</td>
              <td>{checked ? checked.valid ? 'Hợp lệ' : `Lỗi: ${checked.reason}` : 'Chưa kiểm tra'}</td>
              <td><Button type="button" size="sm" variant="outline" disabled={busy || backup.status !== 'ready'} onClick={() => void restore(backup)}>Khôi phục</Button></td></tr>; })}</tbody></table>
          {!loading && backups.length === 0 && <p className="py-3 text-sm text-muted-foreground">Chưa có bản sao lưu.</p>}
        </TableScrollArea>
        {total > 20 && <div className="mt-3 flex items-center gap-3 text-sm"><Button type="button" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Trước</Button>
          Trang {page} / {Math.ceil(total / 20)}<Button type="button" variant="outline" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Sau</Button></div>}
        {restoredDatabase && <p className="mt-3 text-sm">Cơ sở dữ liệu đã khôi phục: <code>{restoredDatabase}</code> · Tệp: <code>{restoredUploadDir}</code>. Quản trị hệ thống có thể kiểm tra trước khi chuyển ứng dụng sang dữ liệu này.</p>}
        {integrity && <p className="mt-3 text-sm">Tham chiếu dữ liệu lỗi: {integrity.references.reduce((sum, item) => sum + item.invalidCount, 0)} · Bản sao lỗi: {integrity.backups.filter((item) => !item.valid).length}</p>}
      </Card>
      <Card><h2 className="mb-3 font-semibold">Lịch và chính sách lưu giữ</h2>
        {policy && <><div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">Lưu bản sao (ngày)<Input type="number" min={1} max={3650} value={policy.retentionDays}
            onChange={(event) => setPolicy({ ...policy, retentionDays: Number(event.target.value) })} /></label>
          <label className="text-sm">Lặp lại (giờ)<Input type="number" min={1} max={168} value={policy.intervalHours}
            onChange={(event) => setPolicy({ ...policy, intervalHours: Number(event.target.value) })} /></label>
          <label className="text-sm">Lưu nhật ký hệ thống (ngày)<Input type="number" min={1} max={3650} value={policy.systemLogRetentionDays}
            onChange={(event) => setPolicy({ ...policy, systemLogRetentionDays: Number(event.target.value) })} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={policy.automaticEnabled}
            onChange={(event) => setPolicy({ ...policy, automaticEnabled: event.target.checked })} />Tự động sao lưu</label>
        </div><p className="my-3 text-xs text-muted-foreground">Lần tự động gần nhất: {policy.lastAutomaticAt ? new Date(policy.lastAutomaticAt).toLocaleString('vi-VN') : 'Chưa có'}</p>
          <Button type="button" disabled={busy} onClick={savePolicy}>Lưu chính sách</Button></>}
      </Card>
      <Card><h2 className="mb-3 font-semibold">Dung lượng lưu trữ</h2>
        {storage && <div className="grid gap-2 text-sm sm:grid-cols-2"><p>Cơ sở dữ liệu: {bytes(storage.database.dataBytes)} dữ liệu / {bytes(storage.database.storageBytes)} lưu trữ</p>
          <p>Chỉ mục: {bytes(storage.database.indexBytes)}</p><p>Số collection: {storage.database.collections}</p>
          <p>Bản sao: {storage.backups.count} bản / {bytes(storage.backups.sizeBytes)}</p></div>}
      </Card>
    </div>
    <ConfirmDialog
      open={Boolean(restoreTarget)}
      onOpenChange={(open) => { if (!open) setRestoreTarget(null); }}
      title="Khôi phục bản sao lưu"
      description="Khôi phục bản sao vào cơ sở dữ liệu riêng? Dữ liệu đang dùng sẽ không bị ghi đè."
      confirmLabel="Khôi phục"
      destructive={false}
      onConfirm={() => void confirmRestore()}
    />
    <ConfirmDialog
      open={expiredCount !== null}
      onOpenChange={(open) => { if (!open) setExpiredCount(null); }}
      title="Dọn bản sao hết hạn"
      description={`Sẽ xóa ${expiredCount ?? 0} bản sao đã hết hạn.`}
      confirmLabel="Dọn"
      destructive
      onConfirm={() => void confirmCleanup()}
    />
  </AppShell>;
}
