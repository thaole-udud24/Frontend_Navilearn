import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Brand } from './Brand';
import { useAuthNavigate } from '../hooks/useAuthNavigate';
import { MOTION_EASE } from '../motionSystem';

// ============================================================================
// SECTION 01: HEADER (SCROLL-AWARE + ACTIVE SECTION SPY + THEME TOGGLE)
// ============================================================================

const NAV_ITEMS = [
  { id: 'problem', href: '#problem', label: 'Khám phá' },
  { id: 'ecosystem', href: '#ecosystem', label: 'Cách hoạt động' },
  { id: 'experience', href: '#experience', label: 'Trải nghiệm' },
  { id: 'quick-start', href: '#quick-start', label: 'Hướng dẫn' },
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
      className={`sticky top-0 z-40 border-b-[1.5px] border-[var(--section-divider)] bg-[var(--bg-header)] backdrop-blur-md transition-all duration-300 ${
        scrolled ? 'shadow-sm' : ''
      }`}
    >
      <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-5 py-4 sm:px-8 lg:px-12">
        <a href="#top" className="shrink-0">
          <Brand />
        </a>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setActiveSection(item.id)}
                className={`group relative whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-200 lg:px-3.5 ${
                  isActive
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--text-primary)]/80 hover:bg-[var(--bg-tertiary)] hover:text-[var(--accent-primary)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId={reduced ? undefined : 'headerActiveUnderline'}
                    transition={{ duration: 0.28, ease: MOTION_EASE }}
                    className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[var(--accent-primary)]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 lg:flex lg:gap-4">
          <ThemeToggle className="h-9 w-9 border-[var(--border-primary)] bg-[var(--surface-card)] text-[var(--text-primary)] shadow-none hover:bg-[var(--bg-tertiary)]" />
          <button
            type="button"
            onClick={() => goToAuth('login')}
            className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors duration-200 hover:bg-[var(--bg-tertiary)] hover:text-[var(--accent-primary)] active:scale-[0.98] lg:px-3.5"
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => goToAuth('register')}
            className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#4e88d9] to-[#3b74c8] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(78,136,217,0.26)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-md active:scale-[0.98] lg:px-5"
          >
            <span>Bắt đầu</span>
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle className="h-9 w-9 border-[var(--border-primary)] bg-[var(--surface-card)] text-[var(--text-primary)] shadow-none hover:bg-[var(--bg-tertiary)]" />
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label="Mở menu điều hướng"
            aria-expanded={drawerOpen}
            className="rounded-lg border border-[var(--border-primary)] bg-[var(--surface-card)] p-2 text-[var(--text-primary)] shadow-sm transition-colors hover:bg-[var(--bg-tertiary)]"
          >
            {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={reduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduced ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: MOTION_EASE }}
            className="overflow-hidden border-t border-[var(--border-primary)] bg-[var(--bg-primary)] px-5 shadow-sm lg:hidden"
          >
            <div className="flex flex-col space-y-2 py-5">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`rounded-lg border-b border-[var(--border-primary)] px-3 py-2.5 text-base font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-tertiary)] text-[var(--accent-primary)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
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
                  className="w-full rounded-lg border border-[var(--border-primary)] py-3 text-center text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-secondary)]"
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
