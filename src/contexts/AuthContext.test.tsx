import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuthContext } from '@/contexts/AuthContext';
import { useAuthStore } from '@/hooks/useAuth';

vi.mock('@/services/account/account.auth.api', () => ({ me: vi.fn(), logout: vi.fn() }));

function Probe() {
  const { user, authReady } = useAuthContext();
  return <p>{authReady ? `ready:${user?.email ?? 'guest'}` : 'loading'}</p>;
}

describe('AuthContext', () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    useAuthStore.setState({ user: null });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('reports a guest once there is no stored session', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(screen.getByText('ready:guest')).toBeTruthy());
  });

  it('throws when used outside the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow(/AuthProvider/);
    spy.mockRestore();
  });
});
