import { Brand } from './Brand';
import { useAuthNavigate } from '../hooks/useAuthNavigate';

// ============================================================================
// SECTION 08: FOOTER
// ============================================================================

export function LandingFooter() {
  const goToAuth = useAuthNavigate();
  return (
    <footer className="bg-white py-10 text-[#172b4d]">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-8 border-b border-[#172b4d]/8 pb-8 md:grid-cols-12">
          <div className="md:col-span-6">
            <Brand />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#172b4d]/65">
              Một cách thông minh hơn để hiểu, sắp xếp và làm chủ tri thức. Nền tảng ôn thi và quản trị tri thức thích ứng theo mục tiêu cá nhân.
            </p>
          </div>

          <div className="flex flex-wrap gap-12 md:col-span-6 md:justify-end">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#172b4d]/45">Điều hướng</div>
              <ul className="mt-3.5 space-y-2.5 text-sm font-medium text-[#172b4d]/80">
                <li><a href="#problem" className="transition-colors hover:text-[#4e88d9]">Khám phá</a></li>
                <li><a href="#ecosystem" className="transition-colors hover:text-[#4e88d9]">Cách hoạt động</a></li>
                <li><a href="#experience" className="transition-colors hover:text-[#4e88d9]">Trải nghiệm</a></li>
              </ul>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#172b4d]/45">Tài khoản</div>
              <div className="mt-3.5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => goToAuth('login')}
                  className="rounded-lg border border-[#172b4d]/10 px-4 py-1.5 text-sm font-semibold text-[#172b4d] transition-colors hover:border-[#4e88d9]/30 hover:bg-[#eaf2ff] hover:text-[#4e88d9]"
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

        <div className="mt-5 flex flex-col justify-between gap-2 text-xs text-[#172b4d]/55 sm:flex-row">
          <span>© 2026 NaviLearn. Không chỉ học. Định hướng tri thức của bạn.</span>
          <span>Lộ trình giúp bạn chuẩn bị; hệ thống không đảm bảo kết quả thi.</span>
        </div>
      </div>
    </footer>
  );
}
