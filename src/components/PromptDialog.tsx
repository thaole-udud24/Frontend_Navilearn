import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface PromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  multiline?: boolean;
  rows?: number;
  inputType?: 'text' | 'password';
  required?: boolean;
  requiredMessage?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  /** Return false (or reject) to keep dialog open and preserve user input; return void/true to close. */
  onConfirm: (value: string) => boolean | void | Promise<boolean | void>;
}

export function PromptDialog({
  open,
  onOpenChange,
  title,
  description,
  label,
  placeholder,
  defaultValue = '',
  multiline = false,
  rows = 4,
  inputType = 'text',
  required = true,
  requiredMessage = 'Vui lòng nhập nội dung trước khi xác nhận.',
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  destructive = false,
  loading = false,
  onConfirm,
}: PromptDialogProps) {
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setValue(defaultValue);
      setError(null);
      setSubmitting(false);
    }
  }, [open, defaultValue]);

  const isBusy = loading || submitting;

  const handleSubmit = async () => {
    const trimmed = value.trim();
    if (required && !trimmed) {
      setError(requiredMessage);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await onConfirm(value);
      if (result !== false) {
        onOpenChange(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thao tác thất bại, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isBusy && onOpenChange(next)}>
      <DialogContent size="sm" expandable={false} className="tw-scope">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <div className="space-y-2 py-1">
          {label && <label className="block text-sm font-medium text-foreground">{label}</label>}
          {multiline ? (
            <textarea
              rows={rows}
              value={value}
              placeholder={placeholder}
              disabled={isBusy}
              autoFocus
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(null);
              }}
              className="w-full rounded-control border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
          ) : (
            <Input
              type={inputType}
              value={value}
              placeholder={placeholder}
              disabled={isBusy}
              autoFocus
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isBusy) {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
            />
          )}
          {error && <p className="text-xs font-medium text-danger">{error}</p>}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isBusy} onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'default'}
            disabled={isBusy}
            onClick={() => void handleSubmit()}
          >
            {isBusy ? 'Đang xử lý…' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
