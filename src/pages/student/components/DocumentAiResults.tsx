import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ENDPOINTS } from '@/services/endpoints';
import { confirmKnowledgeProposal, rejectKnowledgeProposal, type ProposalNode } from '@/services/knowledge';
import type { StudentDocument } from '@/services/student-document';
import type { ApiSuccess } from '@/types/api.d';
import { request } from '@/utils/request';

type SuggestedNode = ProposalNode & { prerequisiteRefs?: string[] };
type Analysis = {
  status: 'READY' | 'UNAVAILABLE' | 'FAILED_NO_TEXT' | 'RETRYING' | 'PENDING';
  summary?: string;
  suggestedNodes?: SuggestedNode[];
  proposal?: string;
  proposalStatus?: 'pending' | 'confirmed' | 'rejected';
};

const label = {
  UNAVAILABLE: 'Dịch vụ AI chưa được cấu hình.',
  FAILED_NO_TEXT: 'Không trích xuất được nội dung văn bản từ tài liệu này.',
  RETRYING: 'Quá trình phân tích gặp lỗi. Hệ thống sẽ thử lại.',
  PENDING: 'Đang chờ AI phân tích tài liệu.',
};

export function DocumentAiResults({ document, onClose }: { document: StudentDocument; onClose: () => void }) {
  const client = useQueryClient();
  const [decision, setDecision] = useState<'confirm' | 'reject' | null>(null);
  const query = useQuery({
    queryKey: ['student-document-ai', document._id, document.uploadedAt],
    queryFn: async () => (await request.get<ApiSuccess<Analysis>>(
      `${ENDPOINTS.studentDocuments.detail(document._id)}/analysis`,
    )).data.data,
    refetchInterval: (result) => result.state.data?.status === 'PENDING' || result.state.data?.status === 'RETRYING' ? 8000 : false,
    retry: false,
  });
  const analysis = query.data;
  const submit = useMutation({
    mutationFn: (action: 'confirm' | 'reject') => (action === 'confirm' ? confirmKnowledgeProposal : rejectKnowledgeProposal)(analysis!.proposal!),
    onSuccess: async () => {
      toast.success('Đã cập nhật đề xuất');
      await Promise.all([query.refetch(), client.invalidateQueries({ queryKey: ['my-knowledge'] })]);
    },
    onError: () => toast.error('Không cập nhật được đề xuất. Vui lòng thử lại.'),
  });
  const names = new Map(analysis?.suggestedNodes?.map((node) => [node.ref, node.name]));

  return <>
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="lg" className="tw-scope overflow-auto">
        <DialogHeader><DialogTitle>{document.title} · Kết quả AI</DialogTitle></DialogHeader>
        {query.isLoading && <p role="status">Đang tải kết quả…</p>}
        {query.isError && <p role="alert">Không tải được kết quả AI.</p>}
        {analysis && analysis.status !== 'READY' && <p role="status">{label[analysis.status]}</p>}
        {analysis?.status === 'READY' && <>
          <div className="space-y-2">
            <h3 className="font-semibold">Tóm tắt</h3>
            <p className="whitespace-pre-wrap text-sm">{analysis.summary}</p>
          </div>
          {!!analysis.suggestedNodes?.length && <div className="space-y-2">
            <h3 className="font-semibold">Đề xuất cấu trúc</h3>
            <ul className="max-h-52 overflow-auto text-sm">
              {analysis.suggestedNodes.map((node) => <li key={node.ref}
                className={node.level === 'chapter' ? 'font-semibold' : node.level === 'topic' ? 'ml-3' : 'ml-6'}>
                {node.name}
                {!!node.prerequisiteRefs?.length && <span className="ml-2 text-xs text-muted-foreground">
                  Tiên quyết · {node.prerequisiteRefs.map((ref) => names.get(ref)).filter(Boolean).join(', ')}
                </span>}
              </li>)}
            </ul>
          </div>}
          {analysis.proposalStatus === 'confirmed' && <p className="text-sm text-success">Đề xuất đã được áp dụng.</p>}
          {analysis.proposalStatus === 'rejected' && <p className="text-sm text-muted-foreground">Đề xuất đã bị từ chối.</p>}
        </>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Đóng</Button>
          {analysis?.proposalStatus === 'pending' && <>
            <Button variant="outline" disabled={submit.isPending} onClick={() => setDecision('reject')}>Từ chối</Button>
            <Button disabled={submit.isPending} onClick={() => setDecision('confirm')}>Áp dụng đề xuất</Button>
          </>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <ConfirmDialog open={Boolean(decision)} onOpenChange={(open) => !open && setDecision(null)}
      title={decision === 'confirm' ? 'Áp dụng đề xuất AI?' : 'Từ chối đề xuất AI?'}
      description={decision === 'confirm'
        ? 'Các chương, chủ đề, khái niệm và quan hệ phù hợp sẽ được bổ sung vào cấu trúc môn học.'
        : 'Đề xuất này sẽ được đánh dấu từ chối.'}
      confirmLabel={decision === 'confirm' ? 'Áp dụng' : 'Từ chối'}
      destructive={decision === 'reject'} onConfirm={() => decision && submit.mutate(decision)} />
  </>;
}
