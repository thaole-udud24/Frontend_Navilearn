import { Loader2 } from 'lucide-react';

export function Loading() {
  return (
    <div className="tw-scope flex items-center justify-center p-12 text-primary" role="status" aria-label="Đang tải">
      <Loader2 className="h-7 w-7 animate-spin" />
    </div>
  );
}
