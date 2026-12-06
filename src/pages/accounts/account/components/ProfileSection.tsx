import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Clock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuthStore } from '@/hooks/useAuth';
import { googleClientId } from '@/lib/googleIdentity';
import { linkGoogleAccount } from '@/services/account/account.auth.api';
import type { GoogleAuthPayload } from '@/services/account/account.auth.types';
import { getProfile, updateProfile, uploadAvatar } from '@/services/account/account.profile.api';
import { accountKeys } from '@/services/account/queryKeys';
import { toApiError } from '@/services/apiError';
import { WEEKDAYS, type Profile, type Weekday } from '@/services/account/account.profile.types';
import { assetUrl } from '@/utils/assetUrl';

const DAY_LABEL: Record<Weekday, string> = {
  mon: 'Thứ 2',
  tue: 'Thứ 3',
  wed: 'Thứ 4',
  thu: 'Thứ 5',
  fri: 'Thứ 6',
  sat: 'Thứ 7',
  sun: 'Chủ nhật',
};

const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

interface ProfileSectionProps {
  /** Admins have no study goals or availability (BR-56 applies to students). */
  variant: 'student' | 'admin';
}

/** FE-STU-73/74/75 and FE-ADM-85: view and edit the signed-in user's profile and avatar. */
export function ProfileSection({ variant }: ProfileSectionProps) {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  const googleLinked = useAuthStore((s) => s.user?.googleLinked);
  const fileInput = useRef<HTMLInputElement>(null);
  const isStudent = variant === 'student';

  const [fullName, setFullName] = useState('');
  const [learningGoal, setLearningGoal] = useState('');
  const [locale, setLocale] = useState<'vi' | 'en'>('vi');
  const [timezone, setTimezone] = useState('Asia/Ho_Chi_Minh');
  const [availability, setAvailability] = useState<Record<Weekday, number>>(
    () => Object.fromEntries(WEEKDAYS.map((day) => [day, 0])) as Record<Weekday, number>,
  );

  const profileQuery = useQuery({ queryKey: accountKeys.profile, queryFn: getProfile });
  const profile = profileQuery.data;
  const {
    id: profileId,
    fullName: savedName = '',
    learningGoal: savedGoal = '',
    locale: savedLocale = 'vi',
    timezone: savedTimezone = 'Asia/Ho_Chi_Minh',
    availability: savedAvailability,
    avatarUrl: savedAvatarUrl,
    googleLinked: savedGoogleLinked,
  } = profile ?? {};

  useEffect(() => {
    if (!profileId || !savedAvailability) return;
    setFullName(savedName ?? '');
    setLearningGoal(savedGoal ?? '');
    setLocale(savedLocale);
    setTimezone(savedTimezone);
    setAvailability(savedAvailability);
  }, [profileId, savedAvailability, savedGoal, savedLocale, savedName, savedTimezone]);

  useEffect(() => {
    if (!profileId) return;
    const current = useAuthStore.getState().user;
    if (current?.id === profileId && (
      current.avatarUrl !== savedAvatarUrl || current.fullName !== savedName
      || current.googleLinked !== savedGoogleLinked
    )) {
      setUser({ ...current, fullName: savedName, avatarUrl: savedAvatarUrl, googleLinked: savedGoogleLinked });
    }
  }, [profileId, savedAvatarUrl, savedGoogleLinked, savedName, setUser]);

  // Keep the header & sidebar (name + avatar) in step with what was just saved or loaded.
  const syncAuthUser = (next: Profile) => {
    const current = useAuthStore.getState().user;
    if (current?.id !== next.id) return;
    queryClient.setQueryData(accountKeys.profile, next);
    setUser({ ...current, fullName: next.fullName, avatarUrl: next.avatarUrl, googleLinked: next.googleLinked, locale: next.locale });
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      updateProfile(
        isStudent
          ? { fullName, learningGoal, locale, timezone, availability }
          : { fullName, locale, timezone },
      ),
    onSuccess: (next) => {
      syncAuthUser(next);
      toast.success('Cập nhật hồ sơ thành công');
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const avatarMutation = useMutation({
    mutationFn: uploadAvatar,
    onSuccess: (next) => {
      syncAuthUser(next);
      toast.success('Cập nhật ảnh đại diện thành công');
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const pickAvatar = (file: File | undefined) => {
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) return void toast.error('Chỉ chấp nhận ảnh PNG, JPG hoặc WEBP');
    if (file.size > AVATAR_MAX_BYTES) return void toast.error('Ảnh tối đa 2 MB');
    avatarMutation.mutate(file);
  };

  async function handleGoogleLink(payload: GoogleAuthPayload, signal: AbortSignal) {
    const user = await linkGoogleAccount(payload, signal);
    const current = useAuthStore.getState().user;
    if (signal.aborted || current?.id !== user.id) return;
    setUser({ ...current, googleLinked: user.googleLinked });
    queryClient.setQueryData<Profile>(accountKeys.profile, (cached) =>
      cached?.id === user.id ? { ...cached, googleLinked: user.googleLinked } : cached,
    );
    toast.success('Đã liên kết tài khoản Google');
  }

  if (profileQuery.isLoading) return <p className="text-sm text-muted-foreground">Đang tải hồ sơ…</p>;
  if (profileQuery.isError || !profile) {
    return (
      <div className="flex items-center gap-3 text-sm text-danger">
        Không tải được hồ sơ.
        <Button variant="outline" size="sm" onClick={() => void profileQuery.refetch()}>
          Thử lại
        </Button>
      </div>
    );
  }

  const avatar = assetUrl(profile.avatarUrl);
  const canSave = fullName.trim().length > 0 && !saveMutation.isPending;
  const isGoogleLinked = profile.googleLinked ?? googleLinked;
  const weeklyQuota = isStudent ? Object.values(availability).reduce((sum, m) => sum + m, 0) : 0;

  return (
    <div className="flex flex-col gap-5">
      {isStudent && (
        <div className="flex items-center gap-2 self-start rounded-badge border border-border bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          Quỹ học hàng tuần: <span className="font-semibold text-foreground">{weeklyQuota} phút / tuần</span>
        </div>
      )}

      <div className="grid items-stretch gap-5 lg:grid-cols-[310px_1fr]">
        {/* Cột trái: avatar + liên kết Google */}
        <aside className="flex h-full flex-col gap-4">
          <div className="flex flex-col items-center gap-3 rounded-card border border-border bg-card p-5 text-center shadow-card">
            <button
              type="button"
              aria-label="Đổi ảnh đại diện"
              onClick={() => fileInput.current?.click()}
              disabled={avatarMutation.isPending}
              className="group relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-primary-hover text-2xl font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {avatar ? (
                <img src={avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                (profile.fullName ?? '').trim().charAt(0).toUpperCase() || '?'
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {avatarMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
              </span>
            </button>
            <input
              ref={fileInput}
              className="hidden"
              type="file"
              accept={AVATAR_TYPES.join(',')}
              onChange={(e) => {
                pickAvatar(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">{profile.fullName}</p>
              <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              disabled={avatarMutation.isPending}
              onClick={() => fileInput.current?.click()}
            >
              <Camera className="h-4 w-4" />
              Đổi ảnh đại diện
            </Button>
          </div>

          {(googleClientId || isGoogleLinked) && (
            <div className="flex flex-1 flex-col justify-between gap-3 rounded-card border border-border bg-card p-5 shadow-card">
              <div>
                <h3 className="text-sm font-semibold">Liên kết tài khoản Google</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {isGoogleLinked
                    ? 'Tài khoản Google đã được liên kết.'
                    : 'Chọn tài khoản Google có cùng email để bật đăng nhập bằng Google.'}
                </p>
              </div>
              {!isGoogleLinked && <GoogleSignInButton intent="link" onCredential={handleGoogleLink} />}
            </div>
          )}
        </aside>

        {/* Cột phải: hồ sơ và thiết lập học tập */}
        <div className="flex flex-col gap-5 rounded-card border border-border bg-card p-5 shadow-card">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Họ tên
          <Input className="mt-1" value={fullName} maxLength={100} onChange={(e) => setFullName(e.target.value)} />
        </label>
        <label className="text-sm">
          Email
          <Input className="mt-1" value={profile.email} disabled />
        </label>
        <div className="text-sm">
          Ngôn ngữ
          <Select value={locale} onValueChange={(v) => setLocale(v as 'vi' | 'en')}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="vi">Tiếng Việt</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="text-sm">
          Múi giờ
          <Select value={timezone} onValueChange={setTimezone}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh</SelectItem>
              <SelectItem value="Asia/Bangkok">Asia/Bangkok</SelectItem>
              <SelectItem value="UTC">UTC</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isStudent && (
        <>
          <label className="text-sm">
            Mục tiêu học tập
            <textarea
              className="mt-1 min-h-24 w-full rounded-control border border-input bg-card p-3 text-sm"
              maxLength={500}
              value={learningGoal}
              onChange={(e) => setLearningGoal(e.target.value)}
            />
          </label>
          <div>
            <p className="mb-2 text-sm font-medium">Thời gian học khả dụng (phút/ngày)</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {WEEKDAYS.map((day) => (
                <label key={day} className="text-xs text-muted-foreground">
                  {DAY_LABEL[day]}
                  <Input
                    className="mt-1"
                    type="number"
                    min={0}
                    max={1440}
                    value={availability[day]}
                    onChange={(e) =>
                      setAvailability((old) => ({
                        ...old,
                        [day]: Math.min(1440, Math.max(0, Math.round(Number(e.target.value)) || 0)),
                      }))
                    }
                  />
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="flex justify-end">
        <Button disabled={!canSave} onClick={() => saveMutation.mutate()}>
          {saveMutation.isPending && <Loader2 className="animate-spin" />}
          Lưu hồ sơ
        </Button>
      </div>
        </div>
      </div>
    </div>
  );
}
