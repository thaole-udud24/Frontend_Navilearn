import { ArrowRight, BookOpen, GraduationCap, Sparkles } from 'lucide-react';

interface HeroBannerProps {
  name: string;
  onStart?: () => void;
}

/** Colorful Modern EdTech Welcome Banner — Blue-Cyan gradient, geometric shapes, and layered
 * graduation/book motif with crisp contrast in both Light and Dark modes. */
export function HeroBanner({ name, onStart }: HeroBannerProps) {
  return (
    <div
      className="relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_14px_34px_rgba(79,143,232,0.22)] sm:p-8"
      style={{ background: 'var(--dash-banner-bg)' }}
    >
      {/* Decorative translucent geometric shapes */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full bg-white/15 blur-[1px]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-24 -bottom-16 h-40 w-40 rounded-full border border-white/20 bg-white/10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -top-8 h-24 w-24 rotate-12 rounded-2xl border border-white/15 bg-white/5"
      />

      <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div className="max-w-lg">
          <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Không gian học tập thông minh</span>
          </div>
          <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-[28px]">
            Xin chào, {name || 'bạn'}!
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-white/90">
            Cùng khám phá hành trình tri thức và chinh phục mục tiêu học tập hôm nay nhé.
          </p>
          <button
            type="button"
            onClick={onStart}
            className="group mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[var(--brand-deep)] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--brand-50)] hover:shadow-lg active:scale-[0.98]"
          >
            <span>Bắt đầu học ngay</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>

        {/* Layered EdTech visual badge (Cap + Book) */}
        <div className="hidden shrink-0 items-center justify-center sm:flex" aria-hidden="true">
          <div className="relative flex h-28 w-28 items-center justify-center rounded-3xl border border-white/25 bg-white/15 shadow-inner backdrop-blur-md">
            <GraduationCap className="h-14 w-14 text-white drop-shadow-sm" />
            <span className="absolute -bottom-2 -left-3 flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-[var(--cyan)] text-white shadow-md">
              <BookOpen className="h-5 w-5" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
