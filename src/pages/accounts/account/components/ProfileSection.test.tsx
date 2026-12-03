import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';

import { useAuthStore } from '@/hooks/useAuth';
import type { Profile } from '@/services/account/account.profile.types';
import { accountKeys } from '@/services/account/queryKeys';
import { ProfileSection } from './ProfileSection';

vi.mock('@/components/GoogleSignInButton', () => ({ GoogleSignInButton: () => null }));

afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null });
});

it('keeps an unsaved profile edit when the Google link status changes', async () => {
  const profile: Profile = {
    id: 'student',
    email: 'student@example.test',
    fullName: 'Tên đã lưu',
    role: 'student',
    googleLinked: false,
    emailVerified: true,
    locale: 'vi',
    timezone: 'Asia/Ho_Chi_Minh',
    learningGoal: '',
    availability: { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 },
    notificationHour: 20,
    defaultRestDays: [],
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(accountKeys.profile, profile);
  useAuthStore.setState({ user: profile });
  render(
    <QueryClientProvider client={client}>
      <ProfileSection variant="student" />
    </QueryClientProvider>,
  );

  const nameInput = screen.getByRole('textbox', { name: 'Họ tên' }) as HTMLInputElement;
  fireEvent.change(nameInput, { target: { value: 'Tên đang chỉnh sửa' } });

  act(() => {
    client.setQueryData(accountKeys.profile, { ...profile, googleLinked: true });
  });

  expect(await screen.findByText('Tài khoản Google đã được liên kết.')).toBeTruthy();
  expect(nameInput.value).toBe('Tên đang chỉnh sửa');
  expect(useAuthStore.getState().user?.googleLinked).toBe(true);
});
