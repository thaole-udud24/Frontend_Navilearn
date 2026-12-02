import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { useAuthStore } from '@/hooks/useAuth';
import { ApiError, toApiError } from '@/services/apiError';
import { ENDPOINTS } from '@/services/endpoints';
import { queryClient } from '@/services/queryClient';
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

    await expect(request.get(ENDPOINTS.auth.me)).resolves.toMatchObject({ status: 200 });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(adapter).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBe('new-refresh');
  });

  it('clears private queries and sends the previous refresh token to logout', async () => {
    const adapter = vi.fn<AxiosAdapter>(async (config) => success(config));
    request.defaults.adapter = adapter;
    useAuthStore.getState().setUser({ id: 'student-a', email: 'a@example.com', fullName: 'Student A', role: 'student' });
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, 'student-a-access');
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, 'student-a-refresh');
    queryClient.setQueryData(['account', 'profile'], { id: 'student-a' });

    useAuthStore.getState().logout();
    expect(useAuthStore.getState().user).toBeNull();
    expect(queryClient.getQueryData(['account', 'profile'])).toBeUndefined();
    expect(localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)).toBeNull();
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
    const pending = request.get(ENDPOINTS.auth.me).catch(toApiError);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    useAuthStore.getState().logout();
    finishRefresh({ data: { data: { accessToken: 'old-access', refreshToken: 'rotated-old' } } });
    const error = await pending;
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'SESSION_CHANGED' });
    expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull();
  });
});
