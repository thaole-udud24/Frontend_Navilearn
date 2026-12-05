import { create } from 'zustand';
import { toast } from 'sonner';
import { useSubjectStore } from '@/hooks/useSubjectStore';
import { useAiChatStore } from '@/hooks/useAiChatStore';
import { logout as revokeLoginSession } from '@/services/account/account.auth.api';
import type { LoginResponse, User } from '@/services/account/account.auth.types';
import { queryClient } from '@/services/queryClient';
import { bindTabSession, clearAuthSession, getTabSessionId, readAuthSession, saveAuthSession } from '@/utils/authSession';
import { invalidateAuthRequests } from '@/utils/request';

interface AuthState {
  user: User | null;
  setUser: (user: User | null) => void;
  startSession: (result: LoginResponse) => void;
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
      useAiChatStore.getState().reset();
      if (current) useSubjectStore.getState().reset();
    }
    set({ user });
  },
  startSession: ({ user, accessToken, refreshToken }) => {
    const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
    saveAuthSession({ id, accessToken, refreshToken });
    bindTabSession(id);
    invalidateAuthRequests();
    get().setUser(user);
  },
  logout: () => {
    const session = readAuthSession();
    const ownSession = session?.id === getTabSessionId() ? session : null;
    const refreshToken = ownSession?.refreshToken;
    invalidateAuthRequests();
    bindTabSession(null);
    if (ownSession) clearAuthSession();
    queryClient.clear();
    useAiChatStore.getState().reset();
    useSubjectStore.getState().reset();
    set({ user: null });
    if (refreshToken) void revokeLoginSession(refreshToken).catch(() => {
      if (!get().user) toast.error('Đã đăng xuất trên thiết bị này nhưng máy chủ chưa thu hồi được phiên.');
    });
  },
}));
