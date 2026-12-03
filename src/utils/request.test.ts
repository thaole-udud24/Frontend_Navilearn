import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { useAuthStore } from '@/hooks/useAuth';
import { ApiError, toApiError } from '@/services/apiError';
import { ENDPOINTS } from '@/services/endpoints';
import { queryClient } from '@/services/queryClient';
import { bindTabSession, readAuthSession, saveAuthSession } from './authSession';
import { invalidateAuthRequests, request } from './request';

const defaultAdapter = request.defaults.adapter;
const success = (config: InternalAxiosRequestConfig) => ({
  config, data: {}, headers: {}, status: 200, statusText: 'OK',
});

function deny(config: InternalAxiosRequestConfig, status: number, code: string): never {
  throw new AxiosError(code, undefined, config, undefined, {
    ...success(config), data: { message: code, code, errors: [] }, status,
  });
}

describe('account request boundaries', () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    invalidateAuthRequests();
    bindTabSession(null);
    useAuthStore.setState({ user: null });
  });

  afterEach(() => {
    request.defaults.adapter = defaultAdapter;
    queryClient.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([[401, 'UNAUTHORIZED'], [403, 'EMAIL_NOT_VERIFIED']])(
    'preserves public login failures without trying to refresh (HTTP %s)',
    async (status, code) => {
      const refresh = vi.spyOn(axios, 'post');
      request.defaults.adapter = async (config) => deny(config, status, code);
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, 'unrelated refresh');

      const error = await request.post(ENDPOINTS.auth.login, {}).catch(toApiError);
      expect(error).toMatchObject({ status, code });
      expect(toApiError(error)).toBe(error);
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it('still refreshes once and retries a protected API call', async () => {
    const refresh = vi.spyOn(axios, 'post').mockResolvedValue({
      data: { data: { accessToken: 'new-access', refreshToken: 'new-refresh' } },
    });
    const adapter = vi.fn<AxiosAdapter>(async (config) => {
      if (config.headers.Authorization !== 'Bearer new-access') deny(config, 401, 'UNAUTHORIZED');
      return success(config);
    });
    request.defaults.adapter = adapter;
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, 'old-access');
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, 'old-refresh');
    bindTabSession(readAuthSession()?.id ?? null);

    await expect(request.get(ENDPOINTS.auth.me)).resolves.toMatchObject({ status: 200 });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(adapter).toHaveBeenCalledTimes(2);
    expect(readAuthSession()?.refreshToken).toBe('new-refresh');
  });

  it('clears private queries and sends the previous refresh token to logout', async () => {
    const adapter = vi.fn<AxiosAdapter>(async (config) => success(config));
    request.defaults.adapter = adapter;
    useAuthStore.getState().startSession({
      user: { id: 'student-a', email: 'a@example.com', fullName: 'Student A', role: 'student' },
      accessToken: 'student-a-access',
      refreshToken: 'student-a-refresh',
    });
    queryClient.setQueryData(['account', 'profile'], { id: 'student-a' });

    useAuthStore.getState().logout();
    expect(useAuthStore.getState().user).toBeNull();
    expect(queryClient.getQueryData(['account', 'profile'])).toBeUndefined();
    expect(readAuthSession()).toBeNull();
    await vi.waitFor(() => expect(adapter).toHaveBeenCalledTimes(1));
    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: ENDPOINTS.auth.logout, data: JSON.stringify({ refreshToken: 'student-a-refresh' }),
    });
  });

  it('prevents an in-flight refresh from restoring a logged-out session', async () => {
    let finishRefresh: (value: unknown) => void = () => undefined;
    const refresh = vi.spyOn(axios, 'post').mockImplementation(() => new Promise((resolve) => {
      finishRefresh = resolve;
    }));
    request.defaults.adapter = async (config) => {
      if (config.url === ENDPOINTS.auth.logout) return success(config);
      return deny(config, 401, 'UNAUTHORIZED');
    };
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, 'old-refresh');
    bindTabSession(readAuthSession()?.id ?? null);
    const pending = request.get(ENDPOINTS.auth.me).catch(toApiError);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    useAuthStore.getState().logout();
    finishRefresh({ data: { data: { accessToken: 'old-access', refreshToken: 'rotated-old' } } });
    const error = await pending;
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'SESSION_CHANGED' });
    expect(readAuthSession()).toBeNull();
  });

  it('never sends a stale tab’s profile update or logout as another account', async () => {
    const adapter = vi.fn<AxiosAdapter>(async (config) => success(config));
    request.defaults.adapter = adapter;
    bindTabSession('session-a');
    saveAuthSession({ id: 'session-b', accessToken: 'account-b', refreshToken: 'refresh-b' });

    await expect(request.patch('/me/profile', { fullName: 'Account A' })).rejects.toMatchObject({ code: 'SESSION_CHANGED' });
    useAuthStore.getState().logout();
    expect(adapter).not.toHaveBeenCalled();
    expect(readAuthSession()?.id).toBe('session-b');
  });

  it('drops a protected response if another tab replaced the session while it was in flight', async () => {
    let finish: (() => void) | undefined;
    const adapter = vi.fn<AxiosAdapter>((config) => new Promise((resolve) => {
      finish = () => resolve(success(config));
    }));
    request.defaults.adapter = adapter;
    bindTabSession('session-a');
    saveAuthSession({ id: 'session-a', accessToken: 'account-a', refreshToken: 'refresh-a' });

    const pending = request.get('/me/profile').catch(toApiError);
    await vi.waitFor(() => expect(adapter).toHaveBeenCalledTimes(1));
    saveAuthSession({ id: 'session-b', accessToken: 'account-b', refreshToken: 'refresh-b' });
    finish?.();
    expect(await pending).toMatchObject({ code: 'SESSION_CHANGED' });
  });

  it('can use refreshed credentials written by a tab sharing the same session ID', async () => {
    const adapter = vi.fn<AxiosAdapter>(async (config) => success(config));
    request.defaults.adapter = adapter;
    bindTabSession('same-session');
    saveAuthSession({ id: 'same-session', accessToken: 'new-access', refreshToken: 'new-refresh' });

    await request.get('/me/profile');
    expect(adapter.mock.calls[0][0].headers.Authorization).toBe('Bearer new-access');
  });

  it('waits for another tab’s refresh after a rotation conflict without clearing its session', async () => {
    const refresh = vi.spyOn(axios, 'post').mockRejectedValue(new ApiError('The session was refreshed', 'SESSION_ALREADY_REFRESHED', 401));
    const adapter = vi.fn<AxiosAdapter>(async (config) => {
      if (config.headers.Authorization !== 'Bearer new-access') deny(config, 401, 'UNAUTHORIZED');
      return success(config);
    });
    request.defaults.adapter = adapter;
    bindTabSession('same-session');
    saveAuthSession({ id: 'same-session', accessToken: 'old-access', refreshToken: 'old-refresh' });

    const pending = request.get('/me/profile');
    await vi.waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(readAuthSession()?.refreshToken).toBe('old-refresh');

    saveAuthSession({ id: 'same-session', accessToken: 'new-access', refreshToken: 'new-refresh' });
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.AUTH_SESSION }));
    await expect(pending).resolves.toMatchObject({ status: 200 });
    expect(readAuthSession()?.refreshToken).toBe('new-refresh');
  });
});
