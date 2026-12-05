import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MascotTransitionOverlay } from '@/components/mascot/MascotTransitionOverlay';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { useAuthStore } from '@/hooks/useAuth';
import { me } from '@/services/account/account.auth.api';
import type { LoginResponse, User } from '@/services/account/account.auth.types';
import { bindTabSession, getTabSessionId, readAuthSession } from '@/utils/authSession';
import { invalidateAuthRequests } from '@/utils/request';

const authStorageKeys: readonly string[] = [STORAGE_KEYS.AUTH_SESSION, STORAGE_KEYS.ACCESS_TOKEN, STORAGE_KEYS.REFRESH_TOKEN];
const FAREWELL_DURATION_MS = 1250;

export interface AuthContextValue {
  /** Signed-in account, or null for a guest. */
  user: User | null;
  /** False while the stored session is still being verified on boot / after another tab changes it. */
  authReady: boolean;
  /** Store the tokens returned by login/register/Google and mark this tab as signed in. */
  startSession: (result: LoginResponse) => void;
  logout: () => void;
  logoutWithFarewell: (signOut: () => void) => void;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Login state for the whole app. Components read it through useAuthContext(); the Zustand store
// (hooks/useAuth.ts) stays the single source of truth so non-React code (axios interceptor) can reach it too.
export function AuthProvider({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const startSession = useAuthStore((state) => state.startSession);
  const logout = useAuthStore((state) => state.logout);
  const [authReady, setAuthReady] = useState(false);
  const [farewellVisible, setFarewellVisible] = useState(false);
  const farewellTimer = useRef<number | null>(null);

  const logoutWithFarewell = useCallback((signOut: () => void) => {
    if (farewellTimer.current !== null) return;
    setFarewellVisible(true);
    farewellTimer.current = window.setTimeout(() => {
      farewellTimer.current = null;
      setFarewellVisible(false);
    }, FAREWELL_DURATION_MS);
    signOut();
  }, []);

  useEffect(() => () => {
    if (farewellTimer.current !== null) window.clearTimeout(farewellTimer.current);
  }, []);

  // Restore the session on boot and re-verify it when another tab signs in/out or switches account.
  useEffect(() => {
    let revision = 0;
    let verifying: string | undefined;

    async function syncAccount(initial = false) {
      const id = readAuthSession()?.id ?? null;
      if (!initial && (id === verifying || (!verifying && id === getTabSessionId()))) return;
      const attempt = ++revision;
      verifying = id ?? undefined;
      invalidateAuthRequests();
      bindTabSession(null);
      setUser(null);
      if (!id) {
        setAuthReady(true);
        return;
      }

      setAuthReady(false);
      try {
        const account = await me(id);
        if (attempt === revision && readAuthSession()?.id === id) {
          bindTabSession(id);
          setUser(account);
        }
      } catch {
        // Keep the tab signed out if the stored session cannot be verified.
      } finally {
        if (attempt === revision) {
          verifying = undefined;
          setAuthReady(true);
        }
      }
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === null || authStorageKeys.includes(event.key)) void syncAccount();
    }

    window.addEventListener('storage', handleStorage);
    void syncAccount(true);
    return () => {
      revision += 1;
      window.removeEventListener('storage', handleStorage);
    };
  }, [setUser]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, authReady, startSession, logout, logoutWithFarewell, setUser }),
    [user, authReady, startSession, logout, logoutWithFarewell, setUser],
  );
  return (
    <AuthContext.Provider value={value}>
      {children}
      <MascotTransitionOverlay visible={farewellVisible} mode="farewell" />
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuthContext must be used inside <AuthProvider>');
  return value;
}
