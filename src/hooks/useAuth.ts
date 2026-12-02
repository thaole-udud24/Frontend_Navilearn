import { create } from 'zustand';
import { toast } from 'sonner';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { useSubjectStore } from '@/hooks/useSubjectStore';
import { logout as revokeLoginSession } from '@/services/account/account.auth.api';
import type { User } from '@/services/account/account.auth.types';
import { queryClient } from '@/services/queryClient';
import { invalidateAuthRequests } from '@/utils/request';

interface AuthState {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
}

// Global UI/session state only — server data (e.g. list results) belongs in React Query, not here.
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  setUser: (user) => {
    const current = get().user;
    if (current?.id !== user?.id || current?.role !== user?.role) {
      invalidateAuthRequests();
      queryClient.clear();
      if (current) useSubjectStore.getState().reset();
    }
    set({ user });
  },
  logout: () => {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    invalidateAuthRequests();
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    queryClient.clear();
    useSubjectStore.getState().reset();
    set({ user: null });
    if (refreshToken) void revokeLoginSession(refreshToken).catch(() => {
      if (!get().user) toast.error('Đã đăng xuất trên thiết bị này nhưng máy chủ chưa thu hồi được phiên.');
    });
  },
}));
