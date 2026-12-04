import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Archive, Download, FileUp } from 'lucide-react';
import { toast } from 'sonner';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { DataTablePage } from '@/components/DataTablePage';
import { EmptyValue } from '@/components/DetailView';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { saveBlob } from '@/utils/download';
import { parseCsv, toCsv } from '@/utils/csv';
import { exportStudentData, getDataActivityLog, getRetentionStats, getStaleRecords } from '@/services/admin-data';
import type {
  AbandonedAssessment,
  DataActivityLogEntry,
  RetentionCollectionStat,
} from '@/services/admin-data/types';
import { exportConcepts, importConcepts } from '@/services/knowledge';
import { exportQuestions } from '@/services/question-bank';

type ExportTarget = 'concept' | 'question';

const ACTION_LABEL: Record<string, string> = {
  'knowledge.import': 'Nhập khái niệm',
  'knowledge.export': 'Xuất khái niệm',
  'question_bank.import': 'Nhập câu hỏi',
  'question_bank.export': 'Xuất câu hỏi',
};

function activityRowLabel(entry: DataActivityLogEntry) {
  const isImport = entry.action.endsWith('.import');
  const detail = isImport
    ? `${entry.meta.createdCount ?? 0} dòng tạo mới, ${entry.meta.errorCount ?? 0} lỗi`
    : `${entry.meta.count ?? 0} dòng`;
  return { loai: isImport ? 'Nhập' : 'Xuất', ketQua: detail };
}

export default function AdminDataRetentionItemsPage() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [staleDays, setStaleDays] = useState(30);
  const [exportTarget, setExportTarget] = useState<ExportTarget>('concept');
  const [studentQuery, setStudentQuery] = useState('');
  const [importing, setImporting] = useState(false);

  const retentionQuery = useQuery({ queryKey: ['admin-data', 'retention-stats'], queryFn: getRetentionStats });
  const staleQuery = useQuery({
    queryKey: ['admin-data', 'stale-records', staleDays],
    queryFn: () => getStaleRecords(staleDays),
  });
  const activityQuery = useQuery({ queryKey: ['admin-data', 'activity-log'], queryFn: () => getDataActivityLog(10) });

  const downloadTemplate = () => {
    const template = '﻿name,description,order,parentConcept\r\nTên khái niệm mới,Mô tả ngắn gọn,0,\r\n';
    saveBlob(new Blob([template], { type: 'text/csv;charset=utf-8' }), 'mau-nhap-khai-niem.csv');
  };

  const handleImportFile = async (file: File) => {
    setImporting(true);
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) {
        toast.error('Tệp không có dòng dữ liệu nào');
        return;
      }
      const result = await importConcepts(
        rows.map((r) => ({
          name: r.name,
          description: r.description || undefined,
          order: r.order ? Number(r.order) : undefined,
          parentConcept: r.parentConcept || null,
        })),
      );
      if (result.errorCount === 0) {
        toast.success(`Nhập thành công ${result.createdCount} dòng, 0 dòng lỗi`);
      } else {
        toast.warning(`Nhập thành công ${result.createdCount} dòng, ${result.errorCount} dòng lỗi (xem console)`);
        // eslint-disable-next-line no-console
        console.warn('Lỗi nhập khái niệm:', result.errors);
      }
      activityQuery.refetch();
    } catch {
      toast.error('Nhập dữ liệu thất bại — kiểm tra lại định dạng tệp CSV');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExport = async () => {
    try {
      if (exportTarget === 'concept') {
        const concepts = await exportConcepts();
        const csv = toCsv(concepts, [
          { header: 'Tên khái niệm', value: (c) => c.name },
          { header: 'Mô tả', value: (c) => c.description },
          { header: 'Trạng thái', value: (c) => c.status },
          { header: 'Thứ tự', value: (c) => c.order },
        ]);
        saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'xuat-khai-niem.csv');
      } else {
        const questions = await exportQuestions({});
        const csv = toCsv(questions, [
          { header: 'Nội dung câu hỏi', value: (q) => q.text },
          { header: 'Loại', value: (q) => q.type },
          { header: 'Độ khó', value: (q) => q.difficulty },
          { header: 'Trạng thái', value: (q) => q.status },
        ]);
        saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'xuat-cau-hoi.csv');
      }
      toast.success('Đã xuất dữ liệu thành công');
      activityQuery.refetch();
    } catch {
      toast.error('Xuất dữ liệu thất bại');
    }
  };

  const handleExportStudent = async () => {
    if (!studentQuery.trim()) {
      toast.error('Nhập email hoặc mã học viên cần xuất dữ liệu');
      return;
    }
    try {
      const bundle = await exportStudentData(studentQuery.trim());
      saveBlob(
        new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }),
        `du-lieu-hoc-vien-${bundle.student.email}.json`,
      );
      toast.success(`Đã xuất dữ liệu của ${bundle.student.fullName}`);
    } catch {
      toast.error('Không tìm thấy học viên hoặc xuất dữ liệu thất bại');
    }
  };

  return (
    <AppShell
      menu={adminMenu}
      title="Dữ liệu"
      breadcrumb={['Trang chủ', 'Vận hành hệ thống', 'Dữ liệu']}
      userName={user?.fullName ?? ''}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <h1 className="mb-4 text-xl font-bold text-foreground">Dữ liệu</h1>

      <div className="mb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-foreground">Lưu trữ dữ liệu theo bộ dữ liệu</h2>
            <p className="text-xs text-muted-foreground">
              Hệ thống không xoá cứng dữ liệu đã có người dùng — bản ghi bị xoá chỉ được chuyển sang trạng thái
              lưu trữ (soft delete), vẫn đếm được ở đây.
            </p>
          </div>
          {retentionQuery.data && (
            <div className="text-xs font-semibold text-foreground">
              Tổng cộng: {retentionQuery.data.totals.active} đang dùng · {retentionQuery.data.totals.archived} lưu trữ ·{' '}
              {retentionQuery.data.totals.active + retentionQuery.data.totals.archived} tổng
            </div>
          )}
        </div>
        <DataTablePage<RetentionCollectionStat>
          columns={[
            { id: 'label', accessorKey: 'label', header: 'Bộ dữ liệu', size: 240 },
            { id: 'active', accessorKey: 'active', header: 'Đang dùng', size: 120 },
            { id: 'archived', accessorKey: 'archived', header: 'Đã lưu trữ', size: 120 },
            {
              id: 'total',
              accessorKey: 'total',
              header: 'Tổng',
              size: 120,
              cell: ({ row }) => <span className="font-semibold">{row.original.total}</span>,
            },
          ] satisfies ColumnDef<RetentionCollectionStat>[]}
          data={retentionQuery.data?.collections ?? []}
          getRowId={(r) => r.key}
          searchPlaceholder="Tìm theo tên bộ dữ liệu…"
          emptyLabel="Chưa có dữ liệu lưu trữ."
        />
      </div>

      <div className="mb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            Bài làm bỏ dở {'>'} {staleDays} ngày ({(staleQuery.data?.abandonedAssessments ?? []).length})
          </h2>
          <Select value={String(staleDays)} onValueChange={(v) => setStaleDays(Number(v))}>
            <SelectTrigger className="h-8 w-[140px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="tw-scope">
              <SelectItem value="7">Quá 7 ngày</SelectItem>
              <SelectItem value="30">Quá 30 ngày</SelectItem>
              <SelectItem value="90">Quá 90 ngày</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <DataTablePage<AbandonedAssessment>
          columns={[
            {
              id: 'owner',
              header: 'Học viên',
              accessorFn: (r) => `${r.owner?.fullName ?? 'Chưa có tên'} (${r.owner?.email ?? 'Chưa có email'})`,
              size: 240,
            },
            {
              id: 'conceptName',
              header: 'Chủ đề',
              accessorFn: (r) => r.conceptName ?? 'Không rõ chủ đề',
              size: 220,
            },
            {
              id: 'startedAt',
              accessorKey: 'startedAt',
              header: 'Ngày bắt đầu',
              size: 140,
              cell: ({ row }) => (
                <span className="text-muted-foreground">
                  {new Date(row.original.startedAt).toLocaleDateString('vi-VN')}
                </span>
              ),
            },
          ] satisfies ColumnDef<AbandonedAssessment>[]}
          data={staleQuery.data?.abandonedAssessments ?? []}
          getRowId={(r) => r.id}
          searchPlaceholder="Tìm theo học viên hoặc chủ đề…"
          emptyLabel="Không có bài làm nào bị bỏ dở quá lâu."
        />

        {(staleQuery.data?.staleArchived ?? []).length > 0 && (
          <Card className="mt-3">
            <p className="mb-2 text-xs font-semibold text-foreground">
              Bản ghi đã lưu trữ quá {staleDays} ngày, có thể xem lại để dọn dẹp thủ công
            </p>
            <div className="flex flex-wrap gap-2">
              {(staleQuery.data?.staleArchived ?? []).map((r) => (
                <span key={r.key} className="rounded-full border border-border px-3 py-1 text-xs">
                  {r.label}: <strong>{r.count}</strong>
                </span>
              ))}
            </div>
          </Card>
        )}
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Nhập dữ liệu (khái niệm)</CardTitle>
          </CardHeader>
          <p className="mb-3 text-xs text-muted-foreground">
            Tải lên một tệp CSV (cột: name, description, order, parentConcept) để tạo hàng loạt khái niệm mới.
          </p>
          <div className="flex flex-col gap-2">
            <Input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              disabled={importing}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportFile(f);
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={downloadTemplate} className="self-start">
              <FileUp className="h-3.5 w-3.5" /> Tải mẫu nhập
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Xuất dữ liệu</CardTitle>
          </CardHeader>
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">Đối tượng</span>
              <Select value={exportTarget} onValueChange={(v) => setExportTarget(v as ExportTarget)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="tw-scope">
                  <SelectItem value="concept">Khái niệm</SelectItem>
                  <SelectItem value="question">Câu hỏi</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <Button type="button" onClick={handleExport}>
              <Download className="h-4 w-4" /> Xuất CSV
            </Button>

            <div className="mt-1 border-t border-border pt-3">
              <span className="text-xs font-semibold text-muted-foreground">Xuất toàn bộ dữ liệu của một học viên</span>
              <div className="mt-1.5 flex gap-2">
                <Input
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Email học viên"
                  className="flex-1"
                />
                <Button type="button" variant="outline" onClick={handleExportStudent}>
                  <Archive className="h-4 w-4" /> Xuất JSON
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <h2 className="mb-2 text-base font-semibold text-foreground">Lịch sử nhập/xuất</h2>
      <DataTablePage<DataActivityLogEntry>
        columns={[
          {
            id: 'createdAt',
            accessorKey: 'createdAt',
            header: 'Thời gian',
            size: 160,
            cell: ({ row }) => new Date(row.original.createdAt).toLocaleString('vi-VN'),
          },
          {
            id: 'type',
            header: 'Loại',
            accessorFn: (r) => activityRowLabel(r).loai,
            size: 100,
          },
          {
            id: 'result',
            header: 'Kết quả',
            accessorFn: (r) => `${ACTION_LABEL[r.action] ?? r.action} — ${activityRowLabel(r).ketQua}`,
            size: 280,
          },
          {
            id: 'actor',
            header: 'Người thực hiện',
            accessorFn: (r) => r.actor?.fullName ?? 'Chưa có tên',
            size: 160,
            cell: ({ row }) =>
              row.original.actor?.fullName ? (
                <span className="text-muted-foreground">{row.original.actor.fullName}</span>
              ) : (
                <EmptyValue />
              ),
          },
        ] satisfies ColumnDef<DataActivityLogEntry>[]}
        data={activityQuery.data ?? []}
        getRowId={(r) => r.id}
        searchPlaceholder="Tìm theo hành động hoặc người thực hiện…"
        emptyLabel="Chưa có lượt nhập/xuất khái niệm hoặc câu hỏi nào."
      />
    </AppShell>
  );
}
