import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Flame,
  Home,
  KeyRound,
  LogOut,
  Menu,
  Search,
  Settings,
  Trophy,
  User,
  X,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { useAuthContext } from '@/contexts/AuthContext';
import { useAuthStore } from '@/hooks/useAuth';
import { studentMenu } from '@/config/menu.student';
import { adminMenu } from '@/config/menu.admin';
import { PATHS } from '@/routes/paths';
import { menuLabel } from './types';
import { assetUrl } from '@/utils/assetUrl';
import { resolveNotificationLink } from '@/utils/notificationLink';
import { ThemeToggle } from '@/components/ThemeToggle';
import { accountKeys, getBadges, getStreak } from '@/services/account';
import {
  listNotificationItems,
  markAllNotificationsRead,
  markNotificationRead,
  notificationItemKeys,
} from '@/services/notification';
import type { NotificationItem } from '@/services/notification/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface HeaderProps {
  title: string;
  breadcrumb?: string[];
  userName: string;
  roleLabel: string;
  onMobileMenuClick: () => void;
  /** Compact single-row topbar (hamburger + inline breadcrumb + search + bell + avatar) with
   * no colored heading band — used by pages whose own content already carries the greeting
   * (e.g. the student dashboard's HeroBanner). Default keeps the original banner-style header. */
  compact?: boolean;
  onToggleSidebar?: () => void;
  onLogout?: () => void;
}

function NotificationBell() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [open, setOpen] = useState(false);

  const { data: listRes, isLoading } = useQuery({
    queryKey: notificationItemKeys.list({ limit: 8 }),
    queryFn: () => listNotificationItems({ limit: 8 }),
    enabled: !!user,
    staleTime: 30_000,
  });

  const { data: unreadRes } = useQuery({
    queryKey: notificationItemKeys.list({ read: false, limit: 1 }),
    queryFn: () => listNotificationItems({ read: false, limit: 1 }),
    enabled: !!user,
    staleTime: 30_000,
  });

  const items = listRes?.data ?? [];
  const unreadCount = unreadRes?.meta?.total ?? items.filter((n) => !n.read).length;

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: notificationItemKeys.all }),
    onError: () => toast.error('Không thể đánh dấu đã đọc, vui lòng thử lại'),
  });

  const readMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: notificationItemKeys.all }),
    onError: () => toast.error('Không thể đánh dấu đã đọc, vui lòng thử lại'),
  });

  const handleOpenItem = (item: NotificationItem) => {
    if (!item.read) readMutation.mutate(item._id);
    setOpen(false);
    const target = resolveNotificationLink(item.link, user?.role);
    if (target) navigate(target);
  };

  const notificationsPath = user?.role === 'admin' ? PATHS.admin.notificationItems : PATHS.student.notifications;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Thông báo"
          data-testid="header-notification-bell"
          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-card transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span
              data-testid="header-notification-badge"
              className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="tw-scope w-80 p-0 sm:w-96">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-sm font-bold text-foreground">Thông báo</span>
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Đánh dấu đã đọc tất cả
            </button>
          )}
        </div>
        <div className="max-h-80 divide-y divide-border overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-center text-xs text-muted-foreground">Đang tải thông báo…</div>
          ) : items.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">Chưa có thông báo nào.</div>
          ) : (
            items.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => handleOpenItem(item)}
                className={cn(
                  'flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/60',
                  !item.read && 'bg-primary/5',
                )}
              >
                <span
                  className={cn(
                    'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                    item.read ? 'bg-transparent' : 'bg-primary',
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className={cn('line-clamp-1 text-xs text-foreground', !item.read ? 'font-bold' : 'font-medium')}>
                    {item.title}
                  </p>
                  {item.content && <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{item.content}</p>}
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString('vi-VN', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
        <div className="border-t border-border p-2 text-center">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate(notificationsPath);
            }}
            className="w-full rounded-control py-1.5 text-xs font-semibold text-primary hover:bg-muted"
          >
            Xem tất cả thông báo
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function AvatarMenu({
  userName,
  roleLabel,
  onLogout,
}: {
  userName: string;
  roleLabel: string;
  onLogout?: () => void;
}) {
  const navigate = useNavigate();
  const { user, logout, logoutWithFarewell } = useAuthContext();
  const displayName = user?.fullName || userName;
  const initial = displayName.trim().charAt(0).toUpperCase();
  const avatar = assetUrl(user?.avatarUrl);
  const isAdmin = user?.role === 'admin';
  const english = user?.locale === 'en';
  const displayRole = english ? (isAdmin ? 'Administrator' : 'Student') : roleLabel;
  const profilePath = isAdmin ? PATHS.admin.profile : PATHS.student.profile;
  const passwordPath = isAdmin ? PATHS.admin.changePassword : PATHS.student.changePassword;
  const handleLogout = () => {
    logoutWithFarewell(onLogout ?? (() => {
      logout();
      navigate(PATHS.login, { replace: true });
    }));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={english ? 'Account' : 'Tài khoản'}
          data-testid="header-avatar-menu"
          className="flex h-10 shrink-0 items-center gap-2 rounded-full py-0.5 pl-0.5 pr-1.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:pr-2.5"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-primary-hover text-sm font-bold text-primary-foreground">
            {avatar ? <img src={avatar} alt={displayName} className="h-full w-full object-cover" /> : initial}
          </span>
          <span className="hidden max-w-[160px] text-left md:block">
            <span className="block truncate text-sm font-semibold leading-tight text-foreground">{displayName}</span>
            <span className="block truncate text-[11px] leading-tight text-muted-foreground">{displayRole}</span>
          </span>
          <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="tw-scope w-60" align="end" sideOffset={8} collisionPadding={8}>
        {/* Text-only identity block: the avatar is already on the trigger, no second copy here. */}
        <div className="px-2.5 py-2">
          <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
          {user?.email && <p className="truncate text-xs text-muted-foreground">{user.email}</p>}
          <p className="mt-0.5 text-[11px] font-medium text-primary">{displayRole}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate(profilePath)}>
          <User className="h-4 w-4" /> {english ? 'Profile' : 'Hồ sơ cá nhân'}
        </DropdownMenuItem>
        {!isAdmin && (
          <DropdownMenuItem onSelect={() => navigate(PATHS.student.settings)}>
            <Settings className="h-4 w-4" /> {english ? 'Account settings' : 'Cài đặt tài khoản'}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => navigate(passwordPath)}>
          <KeyRound className="h-4 w-4" /> {english ? 'Change password' : 'Đổi mật khẩu'}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/')}>
          <Home className="h-4 w-4" /> {english ? 'Back to homepage' : 'Về trang chủ'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-danger focus:text-danger" onSelect={handleLogout}>
          <LogOut className="h-4 w-4" /> {english ? 'Sign out' : 'Đăng xuất'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function StreakBadge() {
  const [badgesOpen, setBadgesOpen] = useState(false);
  const { data: streak } = useQuery({
    queryKey: accountKeys.streak,
    queryFn: getStreak,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });
  const { data: badgesData } = useQuery({
    queryKey: accountKeys.badges,
    queryFn: getBadges,
    enabled: badgesOpen,
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setBadgesOpen(true)}
        title={`Chuỗi ngày học: ${streak?.current ?? 0} ngày · Kỷ lục: ${streak?.longest ?? 0} ngày`}
        aria-label={`Chuỗi ngày học: ${streak?.current ?? 0} ngày`}
        className={cn(
          'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3',
          streak?.activeToday
            ? 'border-amber-foreground/30 bg-amber text-amber-foreground'
            : 'border-border bg-muted/40 text-muted-foreground',
        )}
      >
        <Flame className={cn('h-3.5 w-3.5', streak?.activeToday && 'fill-current')} />
        <span>
          {streak?.current ?? 0}
          <span className="hidden sm:inline"> ngày</span>
        </span>
      </button>
      <Dialog open={badgesOpen} onOpenChange={setBadgesOpen}>
        <DialogContent className="tw-scope max-w-md">
          <DialogHeader>
            <DialogTitle>Chuỗi ngày học &amp; Tủ huy hiệu</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <p className="text-sm text-muted-foreground">
              Hoàn thành bài học, nộp bài có câu trả lời hoặc ôn một thẻ để tính ngày học. Mỗi ngày được tính một lần theo giờ Việt Nam.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-amber-foreground/30 bg-amber p-3 text-center">
                <p className="flex items-center justify-center gap-1.5 text-2xl font-bold text-amber-foreground">
                  <Flame className="h-6 w-6 fill-current" />
                  <span>{streak?.current ?? 0}</span>
                </p>
                <p className="text-xs text-amber-foreground/80">Chuỗi hiện tại (ngày)</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                <p className="text-2xl font-bold text-foreground">{streak?.longest ?? 0}</p>
                <p className="text-xs text-muted-foreground">Kỷ lục dài nhất (ngày)</p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase text-muted-foreground">Huy hiệu mốc chuỗi</p>
              <div className="grid grid-cols-2 gap-2">
                {(badgesData?.catalog ?? []).map((b) => {
                  const earned = (badgesData?.earned ?? []).find((e) => e.code === b.code);
                  return (
                    <div
                      key={b.code}
                      className={cn(
                        'flex items-center gap-2 rounded-xl border p-2.5 text-xs',
                        earned
                          ? 'border-amber-foreground/30 bg-amber/60 text-foreground'
                          : 'border-border bg-muted/20 text-muted-foreground opacity-65',
                      )}
                    >
                      <Trophy
                        className={cn('h-4 w-4 shrink-0', earned ? 'text-amber-foreground' : 'text-muted-foreground')}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{b.name}</p>
                        <p className="text-[11px]">Mốc {b.thresholdDays} ngày</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** One action cluster for every header (Admin + Student): streak (student) · bell · theme · avatar.
 * The theme toggle sits right beside the avatar and is the only theme control in the app. */
function HeaderActions({
  userName,
  roleLabel,
  onLogout,
}: {
  userName: string;
  roleLabel: string;
  onLogout?: () => void;
}) {
  const user = useAuthStore((state) => state.user);
  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
      {user?.role === 'student' && <StreakBadge />}
      <NotificationBell  />
      <ThemeToggle />
      <AvatarMenu userName={userName} roleLabel={roleLabel} onLogout={onLogout} />
    </div>
  );
}

function SidebarToggles({
  onToggleSidebar,
  onMobileMenuClick,
  onBanner,
}: {
  onToggleSidebar?: () => void;
  onMobileMenuClick: () => void;
  onBanner?: boolean;
}) {
  const english = useAuthStore((state) => state.user?.locale === 'en');
  const base =
    'h-9 w-9 shrink-0 items-center justify-center rounded-control focus-visible:outline-none focus-visible:ring-2';
  const tone = onBanner
    ? 'text-white hover:bg-white/10 focus-visible:ring-white'
    : 'text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring';
  return (
    <>
      {/* Exactly one hamburger per breakpoint: collapse on desktop, drawer on mobile/tablet. */}
      <button
        type="button"
        aria-label={english ? 'Toggle navigation sidebar' : 'Thu gọn / mở rộng thanh điều hướng'}
        onClick={onToggleSidebar}
        className={cn(base, tone, 'hidden lg:flex')}
      >
        <Menu className="h-5 w-5" />
      </button>
      <button type="button" aria-label={english ? 'Open menu' : 'Mở menu'} onClick={onMobileMenuClick} className={cn(base, tone, 'flex lg:hidden')}>
        <Menu className="h-5 w-5" />
      </button>
    </>
  );
}

function HeaderQuickSearch() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const english = user?.locale === 'en';
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const items = useMemo(() => {
    const groups = user?.role === 'admin' ? adminMenu : studentMenu;
    const flat: { label: string; group: string; path: string }[] = [];
    groups.forEach((g) => {
      const groupName = menuLabel(g, english) || (english ? 'General' : 'Chung');
      g.items.forEach((item) => {
        const label = menuLabel(item, english);
        if (item.path) flat.push({ label, group: groupName, path: item.path });
        item.children?.forEach((child) => {
          if (child.path) flat.push({ label: menuLabel(child, english), group: label, path: child.path });
        });
      });
    });
    return flat;
  }, [user?.role, english]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return items
      .filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q))
      .slice(0, 8);
  }, [items, query]);

  const goTo = (path: string) => {
    setOpen(false);
    setQuery('');
    navigate(path);
  };

  return (
    <div className="relative hidden w-full max-w-md md:block">
      <label className="relative block w-full">
        <span className="sr-only">{english ? 'Search pages or features' : 'Tìm kiếm trang hoặc tính năng'}</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setQuery('');
              setOpen(false);
            } else if (e.key === 'Enter' && matches.length > 0) {
              e.preventDefault();
              goTo(matches[0].path);
            }
          }}
          placeholder={english ? 'Search pages and features…' : 'Tìm nhanh trang, tính năng...'}
          className="h-10 w-full rounded-control border border-input bg-background pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {query && (
          <button
            type="button"
            aria-label={english ? 'Clear search' : 'Xoá tìm kiếm'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </label>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-card border border-border bg-card shadow-card">
          {matches.length === 0 ? (
            <p className="px-3.5 py-3 text-xs text-muted-foreground">{english ? 'No matching pages.' : 'Không tìm thấy trang phù hợp.'}</p>
          ) : (
            <ul className="max-h-64 overflow-y-auto py-1">
              {matches.map((item) => (
                <li key={item.path}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      goTo(item.path);
                    }}
                    className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm text-foreground hover:bg-muted"
                  >
                    <span className="truncate font-medium">{item.label}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{item.group}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function Header({
  title,
  breadcrumb,
  userName,
  roleLabel,
  onMobileMenuClick,
  compact,
  onToggleSidebar,
  onLogout,
}: HeaderProps) {
  const actions = (
    <HeaderActions userName={userName} roleLabel={roleLabel} onLogout={onLogout} />
  );

  if (compact) {
    return (
      <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur-sm">
        <div className="flex h-16 items-center gap-2 px-3 sm:h-[72px] sm:gap-3 sm:px-6">
          <SidebarToggles onToggleSidebar={onToggleSidebar} onMobileMenuClick={onMobileMenuClick} />

          <div className="flex min-w-0 flex-1 justify-center">
            <HeaderQuickSearch />
          </div>

          {actions}
        </div>
      </header>
    );
  }

  return (
    <header
      className="sticky top-0 z-30 text-primary-foreground"
      style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-hover))' }}
    >
      <div className="flex h-16 items-center gap-2 px-3 sm:h-[72px] sm:gap-3 sm:px-6">
        <SidebarToggles onToggleSidebar={onToggleSidebar} onMobileMenuClick={onMobileMenuClick} onBanner />
        <div className="flex-1" />
        <div className="rounded-full bg-card/95 p-1 shadow-card">{actions}</div>
      </div>

      <div className="px-4 pb-6 pt-1 sm:px-6">
        <div className="flex items-start gap-2">
          <span className="mt-2 inline-block h-2 w-3 shrink-0 rounded-sm bg-danger" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold leading-tight text-white sm:text-[28px]">{title}</h1>
            {breadcrumb && breadcrumb.length > 0 && (
              <p className="truncate text-sm text-white/70">{breadcrumb.join(' / ')}</p>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
