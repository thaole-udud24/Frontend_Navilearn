import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConceptSelect } from '@/components/ConceptSelect';
import { StatusBadge } from '@/components/StatusBadge';
import type { Concept } from '@/services/knowledge';
import { ENDPOINTS } from '@/services/endpoints';
import type { ApiSuccess } from '@/types/api.d';
import { parseCsv, toCsv } from '@/utils/csv';
import { saveBlob } from '@/utils/download';
import { request } from '@/utils/request';

type Structure = { root: Concept; nodes: Concept[] };
type ImportReport = {
  valid: boolean;
  createdCount: number;
  errors: { row?: number; message: string }[];
  warnings: { message: string }[];
};

interface LibraryProps {
  revision: number;
  onCreate: (parent: Concept) => void;
  onView: (concept: Concept) => void;
  onEdit: (concept: Concept) => void;
  onValidate: (root: Concept) => void;
  onCopy: (root: Concept) => void;
  onStatus: (root: Concept) => void;
  onReload: () => void;
}

const refId = (ref: NonNullable<Concept['parentConcept']>) => typeof ref === 'string' ? ref : ref._id;
const csvSafe = (value: string) => /^[=+@\-\t\r]/.test(value) ? `'${value}` : value;

function StructureNodes({ childrenByParent, parent, depth, names, onCreate, onView, onEdit }: {
  childrenByParent: Map<string, Concept[]>;
  parent: string;
  depth: number;
  names: Map<string, string>;
  onCreate: LibraryProps['onCreate'];
  onView: LibraryProps['onView'];
  onEdit: LibraryProps['onEdit'];
}) {
  const nodes = childrenByParent.get(parent) ?? [];
  if (!nodes.length) return null;
  return <ul className={depth > 1 ? 'ml-3 space-y-2 border-l border-border pl-3' : 'space-y-2'}>
    {nodes.map((node) => (
      <li key={node._id}>
        <div className="mb-1 flex flex-wrap items-center gap-2 rounded-control border border-border p-2">
          <span className="mr-auto min-w-0 break-words text-sm font-medium">{node.name}</span>
          <StatusBadge variant={node.status === 'active' ? 'success' : 'neutral'}>
            {node.status === 'active' ? ['Chương', 'Chủ đề', 'Khái niệm'][depth - 1] ?? 'Kiến thức' : 'Đã ngừng'}
          </StatusBadge>
          <Button variant="ghost" size="sm" onClick={() => onView(node)}>Xem chi tiết</Button>
          <Button variant="ghost" size="sm" onClick={() => onEdit(node)}>Chỉnh sửa</Button>
          {depth < 3 && <Button variant="outline" size="sm" onClick={() => onCreate(node)}>
            {depth === 1 ? 'Thêm chủ đề' : 'Thêm khái niệm'}
          </Button>}
          {!!node.prerequisites?.length && <p className="w-full text-xs text-muted-foreground">
            Tiên quyết · {node.prerequisites.map((id) => names.get(refId(id)) ?? (typeof id === 'string' ? 'Ngoài cấu trúc' : id.name)).join(', ')}
          </p>}
        </div>
        <StructureNodes childrenByParent={childrenByParent} parent={node._id} depth={depth + 1}
          names={names} onCreate={onCreate} onView={onView} onEdit={onEdit} />
      </li>
    ))}
  </ul>;
}

function StructureImport({ endpoint, onImported }: { endpoint: string; onImported: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [pending, setPending] = useState(false);
  const run = async (validateOnly: boolean) => {
    if (!file) return;
    setPending(true);
    try {
      let rows: Record<string, string>[];
      if (file.name.toLowerCase().endsWith('.xlsx')) {
        const form = new FormData();
        form.append('file', file);
        const { data } = await request.post<ApiSuccess<Record<string, string>[]>>(`${endpoint}/read-xlsx`, form);
        rows = data.data;
      } else {
        rows = parseCsv(await file.text());
      }
      if (!rows.length || rows.some((row) => !row.key || !row.name)) {
        throw new Error('Tệp cần có các cột key và name, với dữ liệu trên từng dòng.');
      }
      const keys = (value?: string) => value?.split(';').map((key) => key.trim()).filter(Boolean);
      const input = rows.map((row) => ({
        key: row.key, name: row.name, parent: row.parent || undefined, description: row.description,
        order: row.order ? Number(row.order) : undefined, prerequisites: keys(row.prerequisites), related: keys(row.related),
      }));
      const { data } = await request.post<ApiSuccess<ImportReport>>(`${endpoint}/import`, { rows: input, validateOnly });
      setReport(data.data);
      if (data.data.createdCount) {
        toast.success(`Nhập thành công ${data.data.createdCount} kiến thức`);
        setFile(null);
        onImported();
      }
    } catch (error) {
      setReport({ valid: false, createdCount: 0, warnings: [],
        errors: [{ message: error instanceof Error ? error.message : 'Không đọc được tệp cấu trúc' }] });
    } finally {
      setPending(false);
    }
  };
  return <section className="space-y-2 rounded-card border border-border p-3">
    <h3 className="font-semibold">Nhập cấu trúc từ tệp</h3>
    <p className="text-sm text-muted-foreground">
      Tệp CSV hoặc XLSX dùng các cột key, parent, name, description, order, prerequisites, related.
      Cấp chương để trống parent, các mã tiên quyết cách nhau bằng dấu chấm phẩy.
    </p>
    <div className="flex flex-wrap gap-2">
      <Input type="file" aria-label="Tệp cấu trúc mẫu" accept=".csv,.xlsx" className="max-w-sm" disabled={pending}
        onChange={(event) => { setFile(event.target.files?.[0] ?? null); setReport(null); }} />
      <Button variant="outline" disabled={!file || pending} onClick={() => void run(true)}>Kiểm tra tệp</Button>
      <Button disabled={!file || !report?.valid || pending} onClick={() => void run(false)}>Nhập cấu trúc</Button>
    </div>
    {report && <div role="status" className="text-sm">
      {report.createdCount > 0 ? `Đã nhập ${report.createdCount} nút` : report.valid ? 'Tệp hợp lệ' : 'Cần sửa lỗi trước khi nhập'}
      <ul className="max-h-36 overflow-auto">
        {report.errors.map((issue, index) => <li key={index} className="text-danger">
          {issue.row ? `Dòng ${issue.row} · ` : ''}{issue.message}
        </li>)}
        {report.warnings.map((issue, index) => <li key={index} className="text-muted-foreground">{issue.message}</li>)}
      </ul>
    </div>}
  </section>;
}

export function StructureLibrary({ revision, onCreate, onView, onEdit, onValidate, onCopy, onStatus, onReload }: LibraryProps) {
  const [subject, setSubject] = useState('');
  const endpoint = `${ENDPOINTS.knowledgeItems.detail(subject)}/structure`;
  const structure = useQuery({
    queryKey: ['admin-knowledge-structure', subject, revision],
    queryFn: async () => (await request.get<ApiSuccess<Structure>>(endpoint)).data.data,
    enabled: Boolean(subject),
  });
  const result = structure.data;
  const childrenByParent = useMemo(() => {
    const groups = new Map<string, Concept[]>();
    for (const node of result?.nodes ?? []) {
      if (!node.parentConcept) continue;
      const parent = refId(node.parentConcept);
      groups.set(parent, [...(groups.get(parent) ?? []), node]);
    }
    return groups;
  }, [result]);
  const names = new Map(result?.nodes.map((node) => [node._id, node.name]));
  const exportFile = () => {
    if (!result) return;
    const csv = toCsv(result.nodes, [
      { header: 'key', value: (node) => node._id },
      { header: 'parent', value: (node) => node.parentConcept && refId(node.parentConcept) !== subject ? refId(node.parentConcept) : '' },
      { header: 'name', value: (node) => csvSafe(node.name) },
      { header: 'description', value: (node) => csvSafe(node.description) },
      { header: 'order', value: (node) => node.order },
      { header: 'prerequisites', value: (node) => node.prerequisites?.map(refId).filter((id) => names.has(id)).join(';') },
      { header: 'related', value: (node) => node.related?.map(refId).filter((id) => names.has(id)).join(';') },
    ]);
    saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'cau-truc-kien-thuc.csv');
  };

  return <div className="space-y-4 rounded-card border border-border bg-card p-4">
    <div className="max-w-sm">
      <ConceptSelect value={subject} onChange={setSubject} parentConcept={null} includeArchived placeholder="Chọn môn dùng chung" />
    </div>
    {structure.isLoading && <p role="status">Đang tải cây kiến thức…</p>}
    {structure.isError && <p role="alert" className="text-danger">Không tải được cấu trúc đã chọn.</p>}
    {result && <>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onCreate(result.root)}>Thêm chương</Button>
        <Button variant="outline" onClick={() => onValidate(result.root)}>Kiểm tra hợp lệ</Button>
        <Button variant="outline" onClick={() => onCopy(result.root)}>Sao chép</Button>
        <Button variant="outline" onClick={exportFile}>Xuất CSV</Button>
        <Button variant="outline" onClick={() => onStatus(result.root)}>
          {result.root.status === 'active' ? 'Ngừng sử dụng' : 'Khôi phục'}
        </Button>
      </div>
      {!result.nodes.length && <p className="text-sm text-muted-foreground">Môn này chưa có cấu trúc mẫu.</p>}
      <StructureNodes childrenByParent={childrenByParent} parent={subject} depth={1} names={names}
        onCreate={onCreate} onView={onView} onEdit={onEdit} />
      <StructureImport key={subject} endpoint={endpoint} onImported={onReload} />
    </>}
  </div>;
}
