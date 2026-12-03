import { Brand } from './Brand';
import { useAuthNavigate } from '../hooks/useAuthNavigate';

// ============================================================================
// SECTION 08: FOOTER
// ============================================================================

export function LandingFooter() {
  const goToAuth = useAuthNavigate();
  return (
    <footer className="bg-[var(--bg-footer)] py-10 text-[var(--text-primary)]">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-8 border-b border-[var(--border-primary)] pb-8 md:grid-cols-12">
          <div className="md:col-span-6">
            <Brand />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              Một cách thông minh hơn để hiểu, sắp xếp và làm chủ tri thức. Nền tảng ôn thi và quản trị tri thức thích ứng theo mục tiêu cá nhân.
            </p>
          </div>

          <div className="flex flex-wrap gap-12 md:col-span-6 md:justify-end">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)]">Điều hướng</div>
              <ul className="mt-3.5 space-y-2.5 text-sm font-medium text-[var(--text-secondary)]">
                <li><a href="#problem" className="transition-colors hover:text-[var(--accent-primary)]">Khám phá</a></li>
                <li><a href="#ecosystem" className="transition-colors hover:text-[var(--accent-primary)]">Cách hoạt động</a></li>
                <li><a href="#experience" className="transition-colors hover:text-[var(--accent-primary)]">Trải nghiệm</a></li>
              </ul>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)]">Tài khoản</div>
              <div className="mt-3.5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => goToAuth('login')}
                  className="rounded-lg border border-[var(--border-primary)] px-4 py-1.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]/40 hover:bg-[var(--bg-tertiary)] hover:text-[var(--accent-primary)]"
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => goToAuth('register')}
                  className="rounded-lg bg-[#4e88d9] px-4 py-1.5 text-sm font-semibold text-white shadow-sm shadow-[#4e88d9]/20 transition-colors hover:bg-[#3c74c4]"
                >
                  Đăng ký
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col justify-between gap-2 text-xs text-[var(--text-muted)] sm:flex-row">
          <span>© 2026 NaviLearn. Không chỉ học. Định hướng tri thức của bạn.</span>
          <span>Lộ trình giúp bạn chuẩn bị; hệ thống không đảm bảo kết quả thi.</span>
        </div>
      </div>
    </footer>
  );
}
