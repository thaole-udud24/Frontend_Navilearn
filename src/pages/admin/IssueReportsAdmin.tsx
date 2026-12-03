import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, MessageSquareReply, Pencil, XCircle } from 'lucide-react';

import { AppShell } from '@/layouts/AppShell';
import { useAuthStore } from '@/hooks/useAuth';
import { PATHS } from '@/routes/paths';
import { adminMenu } from '@/config/menu.admin';
import { DataTablePage } from '@/components/DataTablePage';
import { PromptDialog } from '@/components/PromptDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { EmptyValue } from '@/components/DetailView';
import { getQuestion, listIssueReports, replyIssueReport, resolveIssueReport } from '@/services/question-bank';
import type { Question, QuestionIssueReport } from '@/services/question-bank/types';
import type { ApiError } from '@/services/apiError';
// B2 "Sửa câu hỏi ngay tại chỗ": reuse the exact same edit dialog/mutation QuestionBankAdmin uses —
// no parallel editor.
import { QuestionRecordDialog } from './QuestionBankAdmin';

const REASON_LABEL: Record<string, string> = {
  wrong_answer: 'Đáp án sai',
  unclear: 'Đề bài không rõ',
  typo: 'Lỗi chính tả',
  duplicate: 'Trùng câu hỏi khác',
  other: 'Khác',
};

export default function IssueReportsAdmin() {
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [tableKey, setTableKey] = useState(0);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [replyTarget, setReplyTarget] = useState<QuestionIssueReport | null>(null);
  const [fixTarget, setFixTarget] = useState<QuestionIssueReport | null>(null);

  const columns: ColumnDef<QuestionIssueReport>[] = [
    {
      accessorKey: 'question',
      header: 'Câu hỏi',
      cell: ({ getValue }) => {
        const q = getValue<QuestionIssueReport['question']>();
        return typeof q === 'string' ? q : q?.text ?? '(Câu hỏi đã bị xoá)';
      },
    },
    {
      accessorKey: 'reason',
      header: 'Lý do',
      cell: ({ getValue }) => REASON_LABEL[getValue<string>()] ?? getValue<string>(),
    },
    {
      accessorKey: 'description',
      header: 'Mô tả',
      cell: ({ getValue }) => getValue<string>()?.trim() || <EmptyValue />,
    },
    {
      accessorKey: 'status',
      header: 'Trạng thái',
      cell: ({ getValue }) => {
        const v = getValue<string>();
        if (v === 'open') return <StatusBadge variant="warning">Đang mở</StatusBadge>;
        if (v === 'resolved') return <StatusBadge variant="success">Đã xử lý</StatusBadge>;
        return <StatusBadge variant="neutral">Đã bỏ qua</StatusBadge>;
      },
    },
    {
      accessorKey: 'reply',
      header: 'Phản hồi SV',
      cell: ({ getValue }) => getValue<string>()?.trim() || <EmptyValue label="Chưa phản hồi" />,
    },
  ];

  return (
    <AppShell
      menu={adminMenu}
      title="Báo lỗi câu hỏi"
      breadcrumb={['Trang chủ', 'Ngân hàng câu hỏi', 'Báo lỗi']}
      userName={user?.fullName ?? ''}
      roleLabel="Quản trị viên"
      compactHeader
      area="admin"
      onLogout={() => {
        logout();
        navigate(PATHS.login);
      }}
    >
      <h1 className="mb-4 text-xl font-bold text-foreground">Báo lỗi câu hỏi</h1>
      <DataTablePage<QuestionIssueReport>
        key={tableKey}
        columns={columns}
        getRowId={(r) => r._id}
        searchPlaceholder="Tìm trong báo lỗi…"
        emptyLabel="Chưa có báo lỗi nào từ sinh viên"
        fetcher={async ({ page, pageSize, search }) => {
          // shortcut: BE issue-report list has no text-search param yet — fetch one page (cap
          // 100) and filter/paginate client-side; upgrade to a server `q` param if it grows past that.
          const res = await listIssueReports({ page: 1, limit: 100 });
          const q = search.trim().toLowerCase();
          const filtered = q
            ? res.data.filter((r) => {
                const questionText = typeof r.question === 'string' ? '' : r.question?.text ?? '';
                return (
                  questionText.toLowerCase().includes(q) ||
                  (r.description ?? '').toLowerCase().includes(q) ||
                  (REASON_LABEL[r.reason] ?? r.reason).toLowerCase().includes(q)
                );
              })
            : res.data;
          const start = (page - 1) * pageSize;
          return { data: filtered.slice(start, start + pageSize), total: filtered.length };
        }}
        rowActions={[
          {
            key: 'edit-question',
            label: 'Sửa câu hỏi ngay tại chỗ',
            icon: <Pencil />,
            hidden: (row) => typeof row.question === 'string' || !row.question,
            onSelect: async (row) => {
              const questionId = typeof row.question === 'string' ? row.question : row.question._id;
              try {
                const full = await getQuestion(questionId);
                setEditingQuestion(full);
              } catch (err) {
                toast((err as ApiError)?.message || 'Không tải được câu hỏi');
              }
            },
          },
          {
            key: 'reply',
            label: 'Gửi phản hồi SV',
            icon: <MessageSquareReply />,
            onSelect: (row) => setReplyTarget(row),
          },
          {
            key: 'fix',
            label: 'Đánh dấu đã xử lý',
            icon: <CheckCircle2 />,
            hidden: (row) => row.status !== 'open',
            onSelect: (row) => setFixTarget(row),
          },
          {
            key: 'dismiss',
            label: 'Bỏ qua',
            icon: <XCircle />,
            danger: true,
            hidden: (row) => row.status !== 'open',
            onSelect: async (row) => {
              await resolveIssueReport(row._id, { action: 'dismiss' });
              toast('Đã bỏ qua báo lỗi');
              setTableKey((k) => k + 1);
            },
          },
        ]}
      />
      {editingQuestion && (
        <QuestionRecordDialog
          key={`edit:${editingQuestion._id}`}
          record={{ mode: 'edit', question: editingQuestion }}
          onClose={() => setEditingQuestion(null)}
          onSaved={() => setTableKey((k) => k + 1)}
        />
      )}
      <PromptDialog
        open={Boolean(replyTarget)}
        onOpenChange={(open) => {
          if (!open) setReplyTarget(null);
        }}
        title="Gửi phản hồi cho sinh viên"
        description="Nội dung phản hồi sẽ được gửi trực tiếp tới sinh viên đã báo lỗi câu hỏi."
        label="Nội dung phản hồi"
        placeholder="Nhập nội dung phản hồi cho sinh viên..."
        defaultValue={replyTarget?.reply ?? ''}
        multiline
        required
        requiredMessage="Vui lòng nhập nội dung phản hồi trước khi gửi."
        confirmLabel="Gửi phản hồi"
        onConfirm={async (message) => {
          if (!replyTarget) return;
          try {
            await replyIssueReport(replyTarget._id, message.trim());
            toast.success('Đã gửi phản hồi cho sinh viên');
            setTableKey((k) => k + 1);
          } catch (err) {
            throw new Error((err as ApiError)?.message || 'Gửi phản hồi thất bại');
          }
        }}
      />
      <PromptDialog
        open={Boolean(fixTarget)}
        onOpenChange={(open) => {
          if (!open) setFixTarget(null);
        }}
        title="Đánh dấu báo lỗi đã xử lý"
        description="Bạn có thể ghi chú ngắn về cách đã khắc phục câu hỏi này (không bắt buộc)."
        label="Ghi chú xử lý"
        placeholder="Ví dụ: Đã chỉnh lại đáp án đúng..."
        multiline
        rows={3}
        required={false}
        confirmLabel="Xác nhận đã xử lý"
        onConfirm={async (resolution) => {
          if (!fixTarget) return;
          await resolveIssueReport(fixTarget._id, { action: 'fix', resolution: resolution.trim() });
          toast.success('Đã xử lý báo lỗi');
          setTableKey((k) => k + 1);
        }}
      />
    </AppShell>
  );
}
