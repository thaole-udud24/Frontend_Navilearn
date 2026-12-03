import { useEffect, useState } from 'react';
import { ConfigProvider } from 'antd';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { queryClient } from '@/services/queryClient';
import { router } from '@/routes';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Toaster } from '@/components/ui/sonner';
import { useAuthStore } from '@/hooks/useAuth';
import { me } from '@/services/account/account.auth.api';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { bindTabSession, getTabSessionId, readAuthSession } from '@/utils/authSession';
import { invalidateAuthRequests } from '@/utils/request';

const authStorageKeys: readonly string[] = [STORAGE_KEYS.AUTH_SESSION, STORAGE_KEYS.ACCESS_TOKEN, STORAGE_KEYS.REFRESH_TOKEN];

// Entry composition only — attaches providers, no business logic.
export function App() {
  const setUser = useAuthStore((state) => state.setUser);
  const [authReady, setAuthReady] = useState(false);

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
        const user = await me(id);
        if (attempt === revision && readAuthSession()?.id === id) {
          bindTabSession(id);
          setUser(user);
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

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Đang khôi phục phiên đăng nhập…
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ConfigProvider>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
          <Toaster position="top-right" />
        </QueryClientProvider>
      </ConfigProvider>
    </ErrorBoundary>
  );
}
