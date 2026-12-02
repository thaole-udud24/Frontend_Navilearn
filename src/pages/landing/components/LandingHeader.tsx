import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { Brand } from './Brand';
import { useAuthNavigate } from '../hooks/useAuthNavigate';
import { MOTION_EASE } from '../motionSystem';

// ============================================================================
// SECTION 01: HEADER (SCROLL-AWARE + ACTIVE SECTION SPY)
// ============================================================================

const NAV_ITEMS = [
  { id: 'problem', href: '#problem', label: 'Khám phá' },
  { id: 'ecosystem', href: '#ecosystem', label: 'Cách hoạt động' },
  { id: 'experience', href: '#experience', label: 'Trải nghiệm' },
] as const;

export function LandingHeader() {
  const goToAuth = useAuthNavigate();
  const reduced = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35] },
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-all duration-300 ${
        scrolled
          ? 'border-[#172b4d]/12 bg-white/95 shadow-sm'
          : 'border-[#172b4d]/8 bg-white/85'
      }`}
    >
      <div className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-4 sm:px-8 lg:px-12">
        <a href="#top" className="shrink-0">
          <Brand />
        </a>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                className={`group relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${
                  isActive
                    ? 'text-[#4e88d9]'
                    : 'text-[#172b4d]/75 hover:bg-[#eaf2ff]/70 hover:text-[#4e88d9]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId={reduced ? undefined : 'headerActiveUnderline'}
                    transition={{ duration: 0.28, ease: MOTION_EASE }}
                    className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#4e88d9]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          <button
            type="button"
            onClick={() => goToAuth('login')}
            className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#172b4d] transition-colors duration-200 hover:bg-[#eaf2ff] hover:text-[#4e88d9] active:scale-[0.98]"
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => goToAuth('register')}
            className="group inline-flex items-center gap-2 rounded-xl bg-[#4e88d9] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#4e88d9]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3c74c4] hover:shadow-md active:scale-[0.98]"
          >
            <span>Bắt đầu</span>
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-label="Mở menu điều hướng"
          aria-expanded={drawerOpen}
          className="rounded-lg border border-[#172b4d]/10 bg-white p-2 text-[#172b4d] shadow-sm transition-colors hover:bg-[#eaf2ff] md:hidden"
        >
          {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={reduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduced ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: MOTION_EASE }}
            className="overflow-hidden border-t border-[#172b4d]/8 bg-white px-5 shadow-sm md:hidden"
          >
            <div className="flex flex-col space-y-2 py-5">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`rounded-lg border-b border-[#172b4d]/8 px-3 py-2.5 text-base font-medium transition-colors ${
                      isActive ? 'bg-[#eaf2ff] text-[#4e88d9]' : 'text-[#172b4d] hover:bg-[#f7f9fc]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <div className="flex flex-col gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    goToAuth('login');
                  }}
                  className="w-full rounded-lg border border-[#172b4d]/10 py-3 text-center text-sm font-semibold text-[#172b4d] transition-colors hover:bg-[#f7f9fc]"
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    goToAuth('register');
                  }}
                  className="w-full rounded-lg bg-[#4e88d9] py-3 text-center text-sm font-semibold text-white shadow-sm shadow-[#4e88d9]/20 transition-colors hover:bg-[#3c74c4]"
                >
                  Bắt đầu
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
