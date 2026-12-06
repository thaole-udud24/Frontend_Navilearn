import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, GraduationCap } from 'lucide-react';

import { cn } from '@/lib/utils';
import { useAuthStore } from '@/hooks/useAuth';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { menuLabel, type MenuGroup, type MenuItem } from './types';

interface SidebarProps {
  groups: MenuGroup[];
  collapsed: boolean;
  mobileOpen: boolean;
  onMobileClose: () => void;
  tagline?: string;
  /** 'dark' reuses the app's existing `.dark` (navy) palette, scoped to just the sidebar — used
   * to tell the Admin area apart from the Student area at a glance. */
  variant?: 'light' | 'dark';
}

// Exact match only — `startsWith` previously meant the root item ('/student', '/admin') matched
// every route underneath it too, so it stayed highlighted no matter which page was actually open.
// No menu item currently points at a route with its own nested sub-pages, so there is nothing to
// prefix-match against; revisit this if one is added later.
function isActive(pathname: string, item: MenuItem): boolean {
  if (item.path && pathname === item.path) return true;
  return item.children?.some((c) => isActive(pathname, c)) ?? false;
}

const TOUR_ID_BY_PATH: Record<string, string> = {
  '/student/courses': 'tour-courses',
  '/student/goals': 'tour-goals',
  '/student/today': 'tour-today',
  '/student/practice': 'tour-practice',
  '/student/flashcard-review': 'tour-flashcards',
};

function MenuLeaf({ item, collapsed, active, english }: { item: MenuItem; collapsed: boolean; active: boolean; english: boolean }) {
  const Icon = item.icon;
  const tourId = item.path ? TOUR_ID_BY_PATH[item.path] : undefined;
  const label = menuLabel(item, english);
  // Every leaf renders the same way regardless of any other flag on it — only the route that's
  // actually open gets the "selected" look, so no item ever stands out as its own special case.
  const content = (
    <Link
      to={item.path ?? '#'}
      data-tour-id={tourId}
      aria-label={collapsed ? label : undefined}
      className={cn(
        'flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-[15px] leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        collapsed && 'justify-center px-0',
        active
          ? 'bg-primary font-semibold text-primary-foreground shadow-card'
          : 'text-foreground hover:bg-muted',
      )}
    >
      {Icon &&
        (active ? (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-control bg-white/20">
            <Icon className="h-4 w-4" />
          </span>
        ) : (
          <Icon className="h-5 w-5 shrink-0" />
        ))}
      {!collapsed && <span className="min-w-0 break-words">{label}</span>}
    </Link>
  );

  if (!collapsed) return content;
  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>{content}</TooltipTrigger>
      <TooltipContent side="right" className="tw-scope">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

const SIDEBAR_SCROLL_KEY = 'navilearn:sidebar-scroll';
let savedSidebarScrollTop = (() => {
  try {
    return Number(sessionStorage.getItem(SIDEBAR_SCROLL_KEY) || 0) || 0;
  } catch {
    return 0;
  }
})();
const savedMenuOpenState = new Map<string, boolean>();

function MenuParent({ item, collapsed, pathname, english }: { item: MenuItem; collapsed: boolean; pathname: string; english: boolean }) {
  const active = isActive(pathname, item);
  const label = menuLabel(item, english);
  const [open, setOpen] = useState(() => active || (savedMenuOpenState.get(item.label) ?? false));
  const Icon = item.icon;
  const reduced = useReducedMotion();
  const parentTourId =
    item.label === 'Mục tiêu ôn thi'
      ? 'tour-goals'
      : item.label === 'Luyện tập'
        ? 'tour-practice'
        : undefined;

  const toggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      savedMenuOpenState.set(item.label, next);
      return next;
    });
  };

  if (collapsed) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={label}
            className={cn(
              'flex h-11 w-full items-center justify-center rounded-control',
              active ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted',
            )}
          >
            {Icon && <Icon className="h-5 w-5" />}
          </button>
        </PopoverTrigger>
        <PopoverContent side="right" align="start" className="tw-scope w-56 p-2">
          <div className="mb-1 px-2 text-sm font-semibold text-foreground">{label}</div>
          {item.children?.map((child) => (
            <Link
              key={child.label}
              to={child.path ?? '#'}
              className={cn(
                'block rounded-control px-3 py-2 text-sm hover:bg-muted',
                isActive(pathname, child) && 'font-semibold text-primary',
              )}
            >
              {menuLabel(child, english)}
            </Link>
          ))}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        data-tour-id={parentTourId}
        className={cn(
          'flex min-h-11 w-full items-center gap-3 rounded-control px-3 py-2 text-[15px] leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          active ? 'bg-muted/60 font-semibold text-foreground' : 'text-foreground hover:bg-muted',
        )}
      >
        {Icon && <Icon className="h-5 w-5 shrink-0" />}
        <span className="min-w-0 flex-1 break-words text-left">{label}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: reduced ? 0 : 0.2 }}>
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="relative ml-5 mt-1 flex flex-col gap-1 border-l border-border pl-3">
              {item.children?.map((child) => (
                <Link
                  key={child.label}
                  to={child.path ?? '#'}
                  className={cn(
                    'relative flex min-h-10 items-center rounded-control px-3 py-2 text-sm leading-snug text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                    isActive(pathname, child) &&
                      'bg-primary/15 font-semibold text-foreground before:absolute before:-left-[13px] before:h-6 before:w-0.5 before:rounded-full before:bg-primary',
                  )}
                >
                  <span
                    className={cn(
                      'mr-2 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/40',
                      isActive(pathname, child) && 'bg-primary',
                    )}
                  />
                  <span className="break-words">{menuLabel(child, english)}</span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SidebarBody({
  groups,
  collapsed,
  pathname,
  english,
}: {
  groups: MenuGroup[];
  collapsed: boolean;
  pathname: string;
  english: boolean;
}) {
  const navRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (navRef.current && savedSidebarScrollTop > 0) {
      navRef.current.scrollTop = savedSidebarScrollTop;
    }
  }, [pathname]);

  const handleScroll = (e: React.UIEvent<HTMLElement>) => {
    savedSidebarScrollTop = e.currentTarget.scrollTop;
    try {
      sessionStorage.setItem(SIDEBAR_SCROLL_KEY, String(savedSidebarScrollTop));
    } catch {
      /* ignore storage errors */
    }
  };

  return (
    <nav
      ref={navRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent hover:[&::-webkit-scrollbar-thumb]:bg-border"
    >
      {groups.map((group, gi) => (
        <div key={group.label ?? gi} className={cn(gi > 0 && 'border-t border-border/70 pt-4')}>
          {group.label && !collapsed && (
            <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              {menuLabel(group, english)}
            </div>
          )}
          <div className="space-y-1">
            {group.items.map((item) =>
              item.children?.length ? (
                <MenuParent key={item.label} item={item} collapsed={collapsed} pathname={pathname} english={english} />
              ) : (
                <MenuLeaf
                  key={item.label}
                  item={item}
                  collapsed={collapsed}
                  active={isActive(pathname, item)}
                  english={english}
                />
              ),
            )}
          </div>
        </div>
      ))}
    </nav>
  );
}

// Account identity (avatar, name, sign-out) lives only in the Header's avatar menu — the sidebar no
// longer repeats the same Avatar + Name + Logout block.

export function Sidebar({
  groups,
  collapsed,
  mobileOpen,
  onMobileClose,
  tagline,
  variant = 'light',
}: SidebarProps) {
  const { pathname } = useLocation();
  const english = useAuthStore((s) => s.user?.locale === 'en');
  const dark = variant === 'dark';

  useEffect(() => {
    if (mobileOpen) onMobileClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const header = (collapsedMode: boolean) => (
    <div
      className={cn(
        'flex h-[72px] shrink-0 flex-col justify-center gap-1.5 border-b border-border px-4',
        collapsedMode && 'items-center',
      )}
    >
      <div className="flex items-center gap-2 overflow-hidden">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-primary text-primary-foreground">
          <GraduationCap className="h-5 w-5" />
        </span>
        {!collapsedMode && <span className="truncate text-lg font-extrabold text-foreground">NaviLearn</span>}
      </div>
      {!collapsedMode && tagline && (
        <span className="pl-11 text-[11px] text-muted-foreground">{tagline}</span>
      )}
    </div>
  );

  return (
    <TooltipProvider>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'relative hidden shrink-0 flex-col border-r border-border bg-card transition-[width] duration-[250ms] ease-in-out lg:sticky lg:top-0 lg:flex lg:h-screen',
          collapsed ? 'w-[76px]' : 'w-[288px]',
          dark && 'dark',
        )}
      >
        {header(collapsed)}
        <SidebarBody groups={groups} collapsed={collapsed} pathname={pathname} english={english} />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onMobileClose}
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"
              aria-hidden
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'fixed left-0 top-0 z-50 flex h-[100dvh] w-[288px] max-w-[85vw] flex-col border-r border-border bg-card lg:hidden',
                dark && 'dark',
              )}
            >
              {header(false)}
              <SidebarBody groups={groups} collapsed={false} pathname={pathname} english={english} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </TooltipProvider>
  );
}
