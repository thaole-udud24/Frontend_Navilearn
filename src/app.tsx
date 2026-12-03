import { ConfigProvider } from 'antd';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { queryClient } from '@/services/queryClient';
import { router } from '@/routes';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider, useAuthContext } from '@/contexts/AuthContext';

function AppProviders() {
  const { authReady } = useAuthContext();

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

// Entry composition only — AuthProvider owns the login state and session restore.
export function App() {
  return (
    <AuthProvider>
      <AppProviders />
    </AuthProvider>
  );
}
