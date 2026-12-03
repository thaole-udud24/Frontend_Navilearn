import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { ENDPOINTS } from '@/services/endpoints';
import { ApiError, toApiError } from '@/services/apiError';
import { clearAuthSession, getTabSessionId, readAuthSession, saveAuthSession } from './authSession';

const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api/v1';
const PEER_REFRESH_TIMEOUT_MS = 2_000;

export const request = axios.create({ baseURL, withCredentials: false });

// Server origin (baseURL without the /api/v1 suffix) — needed to build absolute links to files the
// backend serves outside the API itself, like uploaded assets under /uploads/*.
export const apiOrigin = baseURL.replace(/\/api\/v\d+\/?$/, '');

const publicAuthPaths = new Set<string>([
  ENDPOINTS.auth.login,
  ENDPOINTS.auth.google,
  ENDPOINTS.auth.register,
  ENDPOINTS.auth.verifyEmail,
  ENDPOINTS.auth.resendOtp,
  ENDPOINTS.auth.forgotPassword,
  ENDPOINTS.auth.verifyResetOtp,
  ENDPOINTS.auth.resetPassword,
  ENDPOINTS.auth.refresh,
  ENDPOINTS.auth.logout,
]);

interface SessionRequest extends InternalAxiosRequestConfig {
  authGeneration?: number;
  authSessionId?: string | null;
  retried?: boolean;
}

let authGeneration = 0;
let refreshing: Promise<void> | undefined;

export function invalidateAuthRequests() {
  authGeneration += 1;
  refreshing = undefined;
}

const sessionChanged = () => new ApiError('Phiên đăng nhập đã thay đổi.', 'SESSION_CHANGED');

// The globally-selected subject (GlobalSubjectFilter / useSubjectStore) is cached in
// localStorage and only re-validated against the student's current subject list once per tab
// session. If it points at a subject the server no longer recognizes (deleted/reseeded, or the
// student lost access), every request scoped by it dead-ends with SUBJECT_NOT_FOUND/FORBIDDEN and
// the page never recovers on its own. Broadcasting it here — decoupled from useSubjectStore to
// avoid a circular import (that module pulls in this request client via its API calls) — lets the
// store clear the stale id immediately so the next fetch (and the dropdown label) self-heal.
const STALE_SUBJECT_CODES = new Set(['SUBJECT_NOT_FOUND', 'SUBJECT_FORBIDDEN']);
export const STALE_SUBJECT_EVENT = 'navilearn:subject-selection-invalid';

function reportIfStaleSubjectSelection(error: AxiosError) {
  const code = (error.response?.data as { code?: string } | undefined)?.code;
  if (code && STALE_SUBJECT_CODES.has(code)) {
    window.dispatchEvent(new Event(STALE_SUBJECT_EVENT));
  }
}

function assertCurrentSession(config: SessionRequest) {
  const stored = readAuthSession();
  if (config.authGeneration !== authGeneration || config.authSessionId !== (stored?.id ?? null)) {
    throw sessionChanged();
  }
  return stored;
}

request.interceptors.request.use((config) => {
  const original = config as SessionRequest;
  if (publicAuthPaths.has(config.url ?? '')) return config;
  original.authGeneration ??= authGeneration;
  if (original.authSessionId === undefined) original.authSessionId = getTabSessionId();
  const token = assertCurrentSession(original)?.accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

async function refreshAccessToken(refreshToken: string, original: SessionRequest) {
  const rotate = async () => {
    const session = assertCurrentSession(original);
    if (!session) throw sessionChanged();
    if (session.refreshToken !== refreshToken) return;
    const { data } = await axios.post(`${baseURL}${ENDPOINTS.auth.refresh}`, { refreshToken });
    if (assertCurrentSession(original)?.refreshToken !== refreshToken) throw sessionChanged();
    const { accessToken, refreshToken: newRefreshToken } = data.data;
    saveAuthSession({ ...session, accessToken, refreshToken: newRefreshToken });
  };
  if (navigator.locks) await navigator.locks.request('navilearn-auth-refresh', rotate);
  else await rotate();
}

function waitForPeerRefresh(id: string, previousRefreshToken: string): Promise<boolean> {
  return new Promise((resolve) => {
    const timeout = window.setTimeout(() => finish(false), PEER_REFRESH_TIMEOUT_MS);
    function finish(updated: boolean) {
      window.clearTimeout(timeout);
      window.removeEventListener('storage', checkStorage);
      resolve(updated);
    }
    function checkStorage(event?: StorageEvent) {
      if (event?.key && event.key !== STORAGE_KEYS.AUTH_SESSION) return;
      const session = readAuthSession();
      if (session?.id !== id) finish(false);
      else if (session.refreshToken !== previousRefreshToken) finish(true);
    }
    window.addEventListener('storage', checkStorage);
    checkStorage();
  });
}

request.interceptors.response.use(
  (res) => {
    const original = res.config as SessionRequest;
    if (original.authGeneration !== undefined) assertCurrentSession(original);
    return res;
  },
  async (error: AxiosError) => {
    reportIfStaleSubjectSelection(error);
    const original = error.config as SessionRequest | undefined;
    const generation = original?.authGeneration;
    const session = original && generation !== undefined ? assertCurrentSession(original) : null;
    if (error.response?.status !== 401 || !original || generation === undefined || original.retried) {
      throw toApiError(error);
    }

    if (!session?.refreshToken) throw toApiError(error);
    const { refreshToken } = session;
    original.retried = true;
    const pending = refreshing ?? refreshAccessToken(refreshToken, original);
    refreshing = pending;

    try {
      await pending;
      return request(original);
    } catch (refreshError) {
      const failure = toApiError(refreshError);
      const current = readAuthSession();
      if (generation === authGeneration && current?.id === session.id) {
        if (current.refreshToken !== refreshToken) return request(original);
        if (failure.code === 'SESSION_ALREADY_REFRESHED') {
          if (await waitForPeerRefresh(session.id, refreshToken)) return request(original);
        } else if (failure.status === 401) {
          invalidateAuthRequests();
          clearAuthSession();
          window.location.href = '/login';
        }
      }
      throw failure;
    } finally {
      if (refreshing === pending) refreshing = undefined;
    }
  },
);
