import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, FileText, FolderOpen, Layers } from 'lucide-react';
import { StatCard } from '@/components/StatCard';

import { AppShell } from '@/layouts/AppShell';
import { SubjectFilterPill } from '@/components/GlobalSubjectFilter';
import { useAuthStore } from '@/hooks/useAuth';
import { useSelectedSubject } from '@/hooks/useSubjectStore';
import { PATHS } from '@/routes/paths';
import { studentMenu } from '@/config/menu.student';
import { DataTablePage } from '@/components/DataTablePage';
import { listAssets } from '@/services/asset';
import type { Asset } from '@/services/asset/types';
import { ENDPOINTS } from '@/services/endpoints';
import { DocumentPreviewDialog } from '@/components/DocumentPreviewDialog';
import { EmptyValue } from '@/components/DetailView';

const conceptName = (c: Asset['concept']) => (!c ? '' : typeof c === 'string' ? c : c.name);
const conceptId = (c: Asset['concept']) => (!c ? null : typeof c === 'string' ? c : c._id);

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const FORMAT_LABEL: Record<'pdf' | 'docx', string> = { pdf: 'PDF', docx: 'DOCX' };
const formatOf = (mimeType: string) => (mimeType === 'application/pdf' ? 'pdf' : 'docx');

const columns: ColumnDef<Asset>[] = [
  {
    accessorKey: 'title',
    header: 'Tên tài liệu',
    meta: { enableColumnSearch: true },
    cell: ({ row }) => (
      <span className="flex items-center gap-1.5">
        <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> {row.original.title}
      </span>
    ),
  },
  { id: 'concept', header: 'Môn học', cell: ({ row }) => conceptName(row.original.concept) || <EmptyValue /> },
  {
    id: 'format',
    header: 'Định dạng',
    meta: { filterOptions: ['PDF', 'DOCX'] },
    cell: ({ row }) => FORMAT_LABEL[formatOf(row.original.mimeType)],
  },
  { id: 'size', header: 'Dung lượng', cell: ({ row }) => formatSize(row.original.sizeBytes) },
  {
    id: 'updatedAt',
    header: 'Cập nhật',
    cell: ({ row }) => new Date(row.original.updatedAt).toLocaleDateString('vi-VN'),
  },
];

export interface AssetLibraryProps {
  title: string;
  breadcrumbLabel: string;
  description: string;
  emptyHint: string;
  scopeConceptIds?: string[];
}

export function AssetLibrary({
  title,
  breadcrumbLabel,
  description,
  emptyHint,
  scopeConceptIds,
}: AssetLibraryProps) {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const { selectedSubjectId } = useSelectedSubject();
  const [preview, setPreview] = useState<Asset | null>(null);

  const scoped = scopeConceptIds !== undefined;
  const scopeSet = new Set(scopeConceptIds ?? []);

  return (
    <AppShell
      menu={studentMenu}
      title={title}
      breadcrumb={['Trang chủ', breadcrumbLabel]}
      userName={user?.fullName ?? ''}
      roleLabel="Sinh viên"
      compactHeader
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">{title}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        </div>
        <SubjectFilterPill />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FolderOpen} tone="blue" label="Tài nguyên chung" value={100} suffix="+" />
        <StatCard icon={FileText} tone="mint" label="Định dạng hỗ trợ" value={2} suffix=" loại" />
        <StatCard icon={Layers} tone="amber" label="Phạm vi môn học" value={selectedSubjectId ? 1 : 0} suffix={selectedSubjectId ? ' môn' : ' (tất cả)'} />
        <StatCard icon={Eye} tone="lavender" label="Giới hạn tải" value={20} suffix=" MB" />
      </div>

      <DataTablePage<Asset>
        key={selectedSubjectId ?? 'all'}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm theo tên tài liệu…"
        emptyLabel={emptyHint}
        fetcher={async ({ page, pageSize, search, filters }) => {
          if (scoped && scopeSet.size === 0) return { data: [], total: 0 };
          // shortcut: asset list has no server-side text-search param yet — fetch one page (cap
          // 100) and filter/paginate client-side; upgrade to a server `q` param if it grows past that.
          const res = await listAssets({ limit: 100, subjectId: selectedSubjectId ?? undefined });
          let items = res.data;
          if (scoped) items = items.filter((a) => scopeSet.has(conceptId(a.concept) ?? ''));
          const formatValues = filters.format;
          if (formatValues?.length) items = items.filter((a) => formatValues.includes(FORMAT_LABEL[formatOf(a.mimeType)]));
          if (search) {
            const q = search.toLowerCase();
            items = items.filter((a) => a.title.toLowerCase().includes(q));
          }
          const start = (page - 1) * pageSize;
          return { data: items.slice(start, start + pageSize), total: items.length };
        }}
        rowActions={[
          {
            key: 'view',
            label: 'Xem tài liệu',
            icon: <Eye />,
            onSelect: setPreview,
          },
        ]}
      />
      {preview && <DocumentPreviewDialog
        title={preview.title}
        filename={preview.originalName}
        mimeType={preview.mimeType}
        description={preview.description}
        endpoint={ENDPOINTS.assetItems.detail(preview._id)}
        onClose={() => setPreview(null)}
      />}
    </AppShell>
  );
}
