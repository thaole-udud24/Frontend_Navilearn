import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AppShell } from '@/layouts/AppShell';
import { adminMenu } from '@/config/menu.admin';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TableScrollArea } from '@/components/DataTablePage/TableScrollArea';
import { EmptyValue } from '@/components/DetailView';
import { saveBlob } from '@/utils/download';
import { toApiError } from '@/services/apiError';
import {
  acknowledgeSystemAlert, exportSystemLogs, getAuditEntries, getMonitorThresholds,
  getSystemAlerts, getSystemHealth, getSystemLogs, getSystemMetrics, saveMonitorThresholds,
} from '@/services/system-monitor';
import type { AuditEntry, LogFilters, MonitorThresholds, SystemAlert, SystemLog, SystemMetrics } from '@/services/system-monitor';

type Section = 'logs' | 'metrics' | 'alerts' | 'audit' | 'history';

const sectionLabels: Record<Section, string> = {
  logs: 'Nhật ký hệ thống', metrics: 'Hiệu năng', alerts: 'Cảnh báo',
  audit: 'Thao tác quản trị', history: 'Lịch sử cấu hình',
};

export default function SystemMonitorAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const [section, setSection] = useState<Section>('logs');
  const [page, setPage] = useState(1);
  const [level, setLevel] = useState<LogFilters['level']>();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [total, setTotal] = useState(0);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [health, setHealth] = useState<{ status: string; database: string; uptimeSeconds: number } | null>(null);
  const [alerts, setAlerts] = useState<SystemAlert[]>([]);
  const [thresholds, setThresholds] = useState<MonitorThresholds | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const filters: LogFilters = { page, limit: 20, ...(level && section === 'logs' ? { level } : {}),
    ...(from ? { from: new Date(`${from}T00:00:00`).toISOString() } : {}),
    ...(to ? { to: new Date(`${to}T23:59:59`).toISOString() } : {}) };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const common: LogFilters = { page, limit: 20,
        ...(from ? { from: new Date(`${from}T00:00:00`).toISOString() } : {}),
        ...(to ? { to: new Date(`${to}T23:59:59`).toISOString() } : {}) };
      if (section === 'logs') {
        const result = await getSystemLogs({ ...common, ...(level ? { level } : {}) });
        setLogs(result.items); setTotal(result.meta.total);
      } else if (section === 'metrics') {
        const [nextMetrics, nextHealth] = await Promise.all([getSystemMetrics(), getSystemHealth()]);
        setMetrics(nextMetrics); setHealth(nextHealth);
      } else if (section === 'alerts') {
        const [nextAlerts, nextThresholds] = await Promise.all([getSystemAlerts(), getMonitorThresholds()]);
        setAlerts(nextAlerts); setThresholds(nextThresholds);
      } else {
        const result = await getAuditEntries(section === 'history', common);
        setAudit(result.items); setTotal(result.meta.total);
      }
    } catch (error) {
      toast.error(toApiError(error).message || 'Không tải được dữ liệu giám sát');
    } finally { setLoading(false); }
  }, [section, page, level, from, to]);

  useEffect(() => { void load(); }, [load]);

  const changeSection = (next: Section) => { setSection(next); setPage(1); setTotal(0); };

  const saveThresholds = async () => {
    if (!thresholds || busy) return;
    setBusy(true);
    try {
      const { errorRatePercent, maxP95LatencyMs, maxMemoryMb } = thresholds;
      if (![errorRatePercent, maxP95LatencyMs, maxMemoryMb].every(Number.isFinite) || errorRatePercent < 0 || errorRatePercent > 100 || maxP95LatencyMs < 1 || maxMemoryMb < 1) {
        throw new Error('Ngưỡng cảnh báo không hợp lệ');
      }
      setThresholds(await saveMonitorThresholds({ errorRatePercent, maxP95LatencyMs, maxMemoryMb }));
      setAlerts(await getSystemAlerts());
      toast.success('Cập nhật ngưỡng cảnh báo thành công');
    } catch (error) { toast.error(toApiError(error).message); } finally { setBusy(false); }
  };

  const acknowledge = async (id: string) => {
    setBusy(true);
    try { await acknowledgeSystemAlert(id); setAlerts(await getSystemAlerts()); toast.success('Đã xác nhận cảnh báo'); }
    catch (error) { toast.error(toApiError(error).message); }
    finally { setBusy(false); }
  };

  const downloadLogs = async () => {
    setBusy(true);
    try { saveBlob(await exportSystemLogs(filters), 'nhat-ky-he-thong.csv'); }
    catch (error) { toast.error(toApiError(error).message); }
    finally { setBusy(false); }
  };

  return <AppShell menu={adminMenu} title="Giám sát hệ thống" breadcrumb={['Trang chủ', 'Giám sát hệ thống']}
    userName={user?.fullName ?? ''} roleLabel="Quản trị viên" compactHeader area="admin"
    onLogout={() => { logout(); navigate(PATHS.login); }}>
    <h1 className="mb-4 text-xl font-bold">Giám sát hệ thống</h1>
    <div className="mb-4 flex flex-wrap gap-2">
      {(Object.keys(sectionLabels) as Section[]).map((key) => <Button key={key} type="button"
        variant={section === key ? 'default' : 'outline'} onClick={() => changeSection(key)}>{sectionLabels[key]}</Button>)}
    </div>
    {(section === 'logs' || section === 'audit' || section === 'history') && <Card className="mb-4 flex flex-wrap items-end gap-3">
      <label className="text-sm">Từ ngày<Input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} /></label>
      <label className="text-sm">Đến ngày<Input type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} /></label>
      {section === 'logs' && <label className="text-sm">Mức độ<select className="block h-10 rounded border border-border bg-card px-2" value={level ?? ''}
        onChange={(event) => { setLevel(event.target.value ? event.target.value as LogFilters['level'] : undefined); setPage(1); }}>
        <option value="">Tất cả</option><option value="info">Thông tin</option><option value="warn">Cảnh báo</option><option value="error">Lỗi</option>
      </select></label>}
      <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>Làm mới</Button>
      {section === 'logs' && <Button type="button" onClick={downloadLogs} disabled={busy}>Xuất CSV</Button>}
    </Card>}
    {loading && (section === 'metrics' || section === 'alerts') && <p className="mb-3 text-sm">Đang tải…</p>}
    {section === 'logs' && <Card>
      <TableScrollArea page={page} label={sectionLabels.logs}>
        <table className="w-full text-left text-sm"><thead className="sticky top-0 z-10 bg-card"><tr><th>Thời gian</th><th>Mức độ</th><th>Yêu cầu</th><th>Mã</th><th>Lỗi</th><th>Thời gian xử lý</th></tr></thead>
          <tbody aria-busy={loading}>{logs.map((item) => <tr key={item._id} className="border-t border-border"><td>{new Date(item.createdAt).toLocaleString('vi-VN')}</td><td>{item.level}</td><td>{item.method} {item.path}</td><td>{item.status}</td><td>{item.message || <EmptyValue />}</td><td>{item.durationMs.toFixed(0)} ms</td></tr>)}</tbody></table>
        {logs.length === 0 && <p className="py-4 text-sm text-muted-foreground">{loading ? 'Đang tải…' : 'Chưa có nhật ký.'}</p>}
      </TableScrollArea>
    </Card>}
    {section === 'metrics' && <div className="grid gap-3 sm:grid-cols-3">
      <Card>Trạng thái: <strong>{health?.status ?? '—'}</strong><p>Cơ sở dữ liệu: {health?.database ?? '—'}</p></Card>
      <Card>Yêu cầu trong 60 phút: <strong>{metrics?.requestCount ?? '—'}</strong><p>Lỗi: {metrics?.errorCount ?? '—'} ({metrics?.errorRatePercent ?? '—'}%)</p></Card>
      <Card>Độ trễ trung bình: <strong>{metrics?.avgLatencyMs ?? '—'} ms</strong><p>P95: {metrics?.p95LatencyMs ?? '—'} ms</p></Card>
      <Card>Bộ nhớ: <strong>{metrics?.memoryMb ?? '—'} MB</strong><p>Thời gian chạy: {metrics?.uptimeSeconds ?? '—'} giây</p></Card>
      <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>Làm mới</Button>
    </div>}
    {section === 'alerts' && <div className="flex flex-col gap-4">
      <Card><h2 className="mb-3 font-semibold">Ngưỡng cảnh báo</h2>{thresholds && <div className="grid gap-3 sm:grid-cols-3">
        {([['errorRatePercent', 'Tỷ lệ lỗi (%)'], ['maxP95LatencyMs', 'Độ trễ P95 (ms)'], ['maxMemoryMb', 'Bộ nhớ (MB)']] as const).map(([key, label]) =>
          <label key={key} className="text-sm">{label}<Input type="number" value={thresholds[key]} onChange={(event) =>
            setThresholds({ ...thresholds, [key]: Number(event.target.value) })} /></label>)}
      </div>}<Button type="button" className="mt-3" disabled={busy || !thresholds} onClick={saveThresholds}>Lưu ngưỡng</Button></Card>
      <Card><h2 className="mb-3 font-semibold">Cảnh báo đang hoạt động</h2>
        {alerts.length === 0 ? <p className="text-sm text-muted-foreground">Không có cảnh báo.</p> : alerts.map((alert) =>
          <div key={alert._id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-2 text-sm">
            <span>{alert.message}: {alert.value} / {alert.threshold}</span>
            {alert.acknowledgedAt ? <span>Đã xác nhận</span> : <Button type="button" size="sm" disabled={busy} onClick={() => acknowledge(alert._id)}>Xác nhận</Button>}
          </div>)}</Card>
    </div>}
    {(section === 'audit' || section === 'history') && <Card>
      <TableScrollArea key={section} page={page} label={sectionLabels[section]}>
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-card"><tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Đối tượng</th><th>Chi tiết</th></tr></thead>
          <tbody aria-busy={loading}>{audit.map((entry, index) => <tr key={entry._id ?? `${entry.action}-${index}`} className="border-t border-border">
            <td>{new Date(entry.createdAt).toLocaleString('vi-VN')}</td><td>{entry.actor?.fullName || entry.actor?.email || <EmptyValue />}</td>
            <td>{entry.action}</td><td>{entry.targetType} {entry.targetId}</td><td className="max-w-xs truncate" title={JSON.stringify(entry.meta ?? {})}>{JSON.stringify(entry.meta ?? {})}</td>
          </tr>)}</tbody>
        </table>
        {audit.length === 0 && <p className="py-4 text-sm text-muted-foreground">{loading ? 'Đang tải…' : 'Chưa có nhật ký.'}</p>}
      </TableScrollArea>
    </Card>}
    {(section === 'logs' || section === 'audit' || section === 'history') && total > 20 && <div className="mt-3 flex items-center gap-3 text-sm">
      <Button type="button" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Trước</Button>
      Trang {page} / {Math.ceil(total / 20)}
      <Button type="button" variant="outline" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Sau</Button>
    </div>}
  </AppShell>;
}
