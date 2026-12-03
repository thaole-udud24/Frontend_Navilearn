import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { ApiSuccess } from '@/types/api.d';
import { downloadFile } from '@/utils/download';
import { request } from '@/utils/request';

interface DocumentPreviewProps {
  title: string;
  filename: string;
  mimeType: string;
  endpoint: string;
  onClose: () => void;
  description?: string;
}

export function DocumentPreviewDialog({ title, filename, mimeType, endpoint, description, onClose }: DocumentPreviewProps) {
  const [preview, setPreview] = useState<{ pdfUrl: string } | { text: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const isPdf = mimeType === 'application/pdf';

  useEffect(() => {
    const abort = new AbortController();
    let objectUrl: string | undefined;
    const load = async () => {
      if (isPdf) {
        const { data } = await request.get<Blob>(`${endpoint}/file`, { responseType: 'blob', signal: abort.signal });
        if (abort.signal.aborted) return;
        objectUrl = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
        setPreview({ pdfUrl: objectUrl });
      } else {
        const { data } = await request.get<ApiSuccess<{ text: string }>>(`${endpoint}/preview`, { signal: abort.signal });
        if (!abort.signal.aborted) setPreview({ text: data.data.text });
      }
    };
    void load().catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => {
      abort.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [endpoint, isPdf]);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="xl" className="tw-scope flex max-h-[90dvh] flex-col">
        <DialogHeader>
          <DialogTitle className="break-words pr-14">{title}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-3 break-words">
          <p className="text-sm text-muted-foreground">{filename}</p>
          {description && <p className="text-sm">{description}</p>}
          {failed && <p role="alert">Không mở được bản xem trước. Bạn có thể thử tải tệp xuống.</p>}
          {!failed && !preview && <p role="status">Đang tải nội dung…</p>}
          {preview && 'pdfUrl' in preview && (
            <iframe title={`Nội dung ${title}`} src={preview.pdfUrl} className="h-[60dvh] w-full rounded-control border" />
          )}
          {preview && 'text' in preview && (
            <div className="whitespace-pre-wrap rounded-control border p-4 text-sm">
              {preview.text || 'Tệp này chưa có văn bản có thể hiển thị.'}
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Đóng</Button>
          <Button type="button" onClick={() => void downloadFile(`${endpoint}/file`, filename)
            .catch(() => toast.error('Không thể tải tài liệu xuống'))}>Tải xuống</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
