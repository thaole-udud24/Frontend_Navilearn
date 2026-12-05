import type { QueryClient } from '@tanstack/react-query';
import type { AdminUserFilters } from './account.admin.types';

export const accountKeys = {
  profile: ['account', 'profile'] as const,
  streak: ['account', 'streak'] as const,
  badges: ['account', 'badges'] as const,
  sessions: ['account', 'sessions'] as const,
  users: ['account', 'users'] as const,
  userList: (filters: AdminUserFilters) => ['account', 'users', 'list', filters] as const,
  loginLogs: (id: string, page: number) => ['account', 'users', id, 'login-logs', page] as const,
};

export function invalidateStudyActivity(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: accountKeys.streak }),
    queryClient.invalidateQueries({ queryKey: accountKeys.badges }),
  ]);
}
