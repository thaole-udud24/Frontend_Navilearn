import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { AuthProvider, useAuthContext } from '@/contexts/AuthContext';
import { useAuthStore } from '@/hooks/useAuth';

vi.mock('@/services/account/account.auth.api', () => ({ me: vi.fn(), logout: vi.fn() }));

function Probe() {
  const { user, authReady } = useAuthContext();
  return <p>{authReady ? `ready:${user?.email ?? 'guest'}` : 'loading'}</p>;
}

function SignOutProbe({ onSignOut }: { onSignOut: () => void }) {
  const { logoutWithFarewell } = useAuthContext();
  const [signedOut, setSignedOut] = useState(false);
  if (signedOut) return <p>Login screen</p>;

  const handleLogout = () => {
    const signOut = () => {
      onSignOut();
      setSignedOut(true);
    };
    logoutWithFarewell(signOut);
    logoutWithFarewell(signOut);
  };

  return <button type="button" onClick={handleLogout}>Sign out</button>;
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

  it('shows the farewell after the sign-out callback replaces the screen', () => {
    const onSignOut = vi.fn();
    render(<AuthProvider><SignOutProbe onSignOut={onSignOut} /></AuthProvider>);

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Login screen')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/Tạm biệt/);
  });

  it('throws when used outside the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow(/AuthProvider/);
    spy.mockRestore();
  });
});
