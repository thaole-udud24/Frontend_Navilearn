import { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Compass, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface TourStep {
  targetId: string;
  fallbackTargetId?: string;
  title: string;
  description: string;
  bullets?: string[];
}

export const STUDENT_TOUR_STEPS: TourStep[] = [
  {
    targetId: 'tour-courses',
    title: 'Bước 1: Thêm môn học (Danh mục chung hoặc Tự tạo)',
    description: 'Mở "Môn học của tôi" trên thanh menu bên trái để thêm môn học:',
    bullets: [
      'Danh mục chung: Bấm "+ Thêm môn" → "Chọn từ danh mục chung" → chọn môn có sẵn (đã có cây kiến thức, bài học & lộ trình mẫu).',
      'Tự tạo môn mới: Bấm "+ Thêm môn" → "Tự tạo môn mới" → nhập tên môn & mô tả (có thể tự thêm kiến thức hoặc nhờ AI đề xuất).',
    ],
  },
  {
    targetId: 'tour-goals',
    title: 'Bước 2: Tạo mục tiêu & lộ trình học',
    description: 'Bấm "Mục tiêu ôn thi" → "Lộ trình & mục tiêu" → bấm "+ Mục tiêu mới":',
    bullets: [
      'Chọn môn học (môn chuẩn hoặc môn cá nhân), loại kỳ thi và điểm mong muốn.',
      'Chọn ngày bắt đầu, hạn chót và số phút học mỗi ngày → bấm "Tạo lộ trình" rồi "Xác nhận" để kích hoạt.',
    ],
  },
  {
    targetId: 'tour-today',
    fallbackTargetId: 'tour-goals',
    title: 'Bước 3: Vào học bài kế tiếp',
    description: 'Mở "Mục tiêu ôn thi → Hôm nay" hoặc bấm nút "Vào học" ngay trên thẻ môn:',
    bullets: [
      'Hệ thống mở thẳng bài học chưa hoàn thành kế tiếp trong lộ trình.',
      'Đọc lý thuyết, thêm ghi chú cá nhân (đánh dấu Cần ôn) và làm quiz cuối buổi.',
    ],
  },
  {
    targetId: 'tour-practice',
    title: 'Bước 4: Luyện tập & Sổ câu sai',
    description: 'Mở "Luyện tập" để củng cố kiến thức theo từng chủ đề:',
    bullets: [
      'Trắc nghiệm: Làm bài luyện tập, xem điểm & mức độ thành thạo thay đổi.',
      'Sổ câu sai: Xem lại các câu đã làm sai và bấm "Làm lại câu sai" để ôn kỹ.',
    ],
  },
  {
    targetId: 'tour-flashcards',
    fallbackTargetId: 'tour-practice',
    title: 'Bước 5: Ôn thẻ ghi nhớ (SM-2)',
    description: 'Mở "Luyện tập → Ôn thẻ ghi nhớ" để ôn các thẻ đến hạn hằng ngày:',
    bullets: [
      'Chọn bộ thẻ theo môn và đánh giá mức nhớ (Quên / Khó / Tốt / Dễ).',
      'Thuật toán lặp lại ngắt quãng SM-2 tự động hẹn lịch ôn lại tối ưu.',
    ],
  },
  {
    targetId: 'tour-support',
    title: 'Mở lại hướng dẫn bất cứ lúc nào',
    description: 'Nếu quên thao tác ở bất kỳ trang nào:',
    bullets: [
      'Bấm nút "Hỗ trợ" (biểu tượng cờ lê) ở góc dưới bên phải màn hình.',
      'Chọn "Hướng dẫn" để mở lại hướng dẫn từng nút này.',
    ],
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function QuickStartTour({
  open,
  steps,
  onClose,
}: {
  open: boolean;
  steps: TourStep[];
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, steps.length - 1));
      else if (e.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, steps.length]);

  useLayoutEffect(() => {
    if (!open) return;
    const step = steps[index];
    if (!step) return;

    const findVisibleTarget = (id?: string) => {
      if (!id) return null;
      const el = document.querySelector(`[data-tour-id="${id}"]`) as HTMLElement | null;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? el : null;
    };

    const updateRect = () => {
      const el = findVisibleTarget(step.targetId) ?? findVisibleTarget(step.fallbackTargetId);
      if (!el) {
        setRect(null);
        return;
      }
      el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };

    updateRect();
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);
    return () => {
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [open, index, steps]);

  if (!open || steps.length === 0) return null;

  const step = steps[index];
  const isLast = index === steps.length - 1;
  const pad = 6;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const cardWidth = Math.min(390, vw - 32);

  let cardTop = Math.max(16, vh / 2 - 140);
  let cardLeft = Math.max(16, (vw - cardWidth) / 2);

  if (rect) {
    const spaceRight = vw - (rect.left + rect.width + pad);
    if (spaceRight >= cardWidth + 24) {
      cardLeft = rect.left + rect.width + pad + 16;
      cardTop = Math.min(Math.max(16, rect.top - 8), vh - 300);
    } else if (rect.left - pad >= cardWidth + 24) {
      cardLeft = rect.left - pad - cardWidth - 16;
      cardTop = Math.min(Math.max(16, rect.top - 8), vh - 300);
    } else {
      cardLeft = Math.min(Math.max(16, rect.left), vw - cardWidth - 16);
      const spaceBelow = vh - (rect.top + rect.height + pad);
      cardTop = spaceBelow >= 280 ? rect.top + rect.height + pad + 12 : Math.max(16, rect.top - pad - 280);
    }
  }

  return createPortal(
    <div className="tw-scope fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label={step.title}>
      <div className="fixed inset-0 bg-black/55 transition-opacity" onClick={onClose} />

      {rect && (
        <div
          className="pointer-events-none fixed z-[101] rounded-xl ring-4 ring-primary transition-all duration-200"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.55)',
          }}
        />
      )}

      <div
        className="fixed z-[102] flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 text-foreground shadow-2xl transition-all duration-200"
        style={{ top: cardTop, left: cardLeft, width: cardWidth }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
            <Sparkles className="h-3 w-3" />
            <span>
              Hướng dẫn {index + 1}/{steps.length}
            </span>
          </div>
          <button
            type="button"
            aria-label="Đóng hướng dẫn"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Compass className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold leading-snug text-foreground">{step.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.description}</p>
            {step.bullets && step.bullets.length > 0 && (
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-foreground">
                {step.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Bỏ qua
          </button>
          <div className="flex items-center gap-1.5">
            {index > 0 && (
              <Button type="button" variant="outline" size="sm" onClick={() => setIndex((i) => i - 1)}>
                <ArrowLeft className="h-3.5 w-3.5" /> Trước
              </Button>
            )}
            {isLast ? (
              <Button type="button" size="sm" onClick={onClose}>
                Hoàn tất
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={() => setIndex((i) => i + 1)}>
                Tiếp <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
