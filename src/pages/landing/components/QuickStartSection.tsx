import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Compass,
  GraduationCap,
  Layers,
  Network,
  Percent,
  Target,
} from 'lucide-react';
import { PATHS } from '@/routes/paths';

const STEPS = [
  {
    num: '01',
    title: 'Thêm môn học',
    menuLabel: 'Môn học của tôi',
    desc: 'Chọn môn từ danh mục chuẩn hoặc tự tạo môn riêng để bắt đầu không gian học tập.',
    details: [
      'Vào mục "Môn học của tôi" trên thanh menu bên trái.',
      'Chọn môn có sẵn từ danh mục hoặc bấm "Thêm môn học" để tạo mới.',
      'Có thể tải thêm tài liệu cá nhân (slide, đề cương, đề thi cũ) cho môn đó.',
    ],
  },
  {
    num: '02',
    title: 'Tạo mục tiêu & lộ trình',
    menuLabel: 'Mục tiêu ôn thi',
    desc: 'Nhập kỳ thi, điểm mong muốn và quỹ thời gian mỗi ngày để hệ thống tự lập lộ trình.',
    details: [
      'Mở "Mục tiêu ôn thi" → bấm "Mục tiêu mới".',
      'Chọn môn học, loại kỳ thi, điểm mục tiêu, hạn chót và số phút học mỗi ngày.',
      'Xem trước lộ trình đề xuất theo từng buổi rồi bấm "Xác nhận" để kích hoạt.',
    ],
  },
  {
    num: '03',
    title: 'Học theo buổi Hôm nay & Luyện tập',
    menuLabel: 'Hôm nay · Luyện tập',
    desc: 'Mỗi ngày chỉ cần mở buổi học hôm nay, làm trắc nghiệm và ôn thẻ ghi nhớ.',
    details: [
      'Vào "Hôm nay" để mở bài học trong ngày, đọc lý thuyết và ghi chú cá nhân.',
      'Vào "Luyện tập" làm câu hỏi trắc nghiệm, xem giải thích câu sai và làm lại.',
      'Vào "Ôn thẻ ghi nhớ" để ôn thẻ đến hạn hằng ngày theo thuật toán SM-2.',
    ],
  },
] as const;

const MENU_PREVIEW = [
  { label: 'Trang chủ', icon: Compass, step: null },
  { label: 'Môn học của tôi', icon: BookOpen, step: '01' },
  { label: 'Mục tiêu ôn thi', icon: Target, step: '02' },
  { label: 'Bản đồ tri thức', icon: Network, step: null },
  { label: 'Hôm nay', icon: CalendarDays, step: '03' },
  { label: 'Luyện tập', icon: Percent, step: '03' },
  { label: 'Ôn thẻ ghi nhớ', icon: Layers, step: '03' },
] as const;

export function QuickStartSection() {
  const [activeStep, setActiveStep] = useState<'01' | '02' | '03'>('01');
  const current = STEPS.find((s) => s.num === activeStep) ?? STEPS[0];

  return (
    <section
      id="quick-start"
      className="relative scroll-mt-20 bg-[var(--bg-deep)] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-12">
        <div className="mb-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
              <span className="h-[1.5px] w-6 bg-[var(--accent-primary)]" />
              <span>08 // Hướng dẫn bắt đầu nhanh</span>
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Bắt đầu trong 3 bước (2 phút)
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
              Chọn từng bước bên dưới để xem hướng dẫn chi tiết và vị trí tương ứng trên thanh menu sinh viên.
            </p>
          </div>
          <Link
            to={PATHS.login}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:opacity-95"
          >
            <span>Bắt đầu ngay</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid items-stretch gap-6 lg:grid-cols-12">
          {/* Left: 3 interactive step cards + detailed checklist */}
          <div className="flex flex-col gap-4 lg:col-span-8">
            <div className="grid gap-3 sm:grid-cols-3">
              {STEPS.map((s) => {
                const selected = s.num === activeStep;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setActiveStep(s.num)}
                    className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                      selected
                        ? 'border-primary bg-primary/5 shadow-md ring-2 ring-primary/20'
                        : 'border-border bg-card shadow-card hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-xs font-extrabold ${
                          selected ? 'bg-primary text-primary-foreground' : 'bg-primary/12 text-primary'
                        }`}
                      >
                        {s.num}
                      </span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        {s.menuLabel}
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-foreground sm:text-base">{s.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 rounded-2xl border border-border bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                <span className="text-sm font-bold text-foreground">
                  Chi tiết Bước {current.num}: {current.title}
                </span>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  Mục menu: {current.menuLabel}
                </span>
              </div>
              <ul className="mt-3 space-y-2.5">
                {current.details.map((line) => (
                  <li key={line} className="flex items-start gap-2.5 text-xs text-foreground sm:text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Interactive Student Menu Preview Mockup */}
          <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-card lg:col-span-4">
            <div>
              <div className="mb-3 flex items-center gap-2 border-b border-border pb-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <GraduationCap className="h-4 w-4" />
                </span>
                <span className="text-sm font-extrabold text-foreground">Menu Sinh viên</span>
                <span className="ml-auto text-[11px] text-muted-foreground">Minh họa</span>
              </div>
              <ul className="space-y-1.5">
                {MENU_PREVIEW.map((item) => {
                  const Icon = item.icon;
                  const isHighlighted = item.step === activeStep;
                  return (
                    <li key={item.label}>
                      <button
                        type="button"
                        onClick={() => item.step && setActiveStep(item.step)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                          isHighlighted
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : item.step
                              ? 'bg-muted/50 text-foreground hover:bg-muted'
                              : 'text-muted-foreground'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="h-3.5 w-3.5" />
                          <span>{item.label}</span>
                        </span>
                        {item.step && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                              isHighlighted
                                ? 'bg-white/20 text-white'
                                : 'bg-primary/12 text-primary'
                            }`}
                          >
                            Bước {item.step}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <p className="mt-4 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
              Mẹo: Sau khi đăng nhập, bạn có thể bấm nút <strong>Hỗ trợ → Hướng dẫn</strong> ở góc dưới bên phải để xem lại hướng dẫn từng nút bất cứ lúc nào.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
