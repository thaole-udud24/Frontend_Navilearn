import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { ENDPOINTS } from '@/services/endpoints';
import { ApiError, toApiError } from '@/services/apiError';

const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api/v1';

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
  retried?: boolean;
}

let authGeneration = 0;
let refreshing: Promise<void> | undefined;

export function invalidateAuthRequests() {
  authGeneration += 1;
  refreshing = undefined;
}

const sessionChanged = () => new ApiError('Phiên đăng nhập đã thay đổi.', 'SESSION_CHANGED');

request.interceptors.request.use((config) => {
  const original = config as SessionRequest;
  if (publicAuthPaths.has(config.url ?? '')) return config;
  original.authGeneration ??= authGeneration;
  if (original.authGeneration !== authGeneration) throw sessionChanged();
  const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

async function refreshAccessToken(refreshToken: string, generation: number) {
  const { data } = await axios.post(`${baseURL}${ENDPOINTS.auth.refresh}`, { refreshToken });
  if (generation !== authGeneration || localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) !== refreshToken) {
    throw sessionChanged();
  }
  const { accessToken, refreshToken: newRefreshToken } = data.data;
  localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
  localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, newRefreshToken);
}

request.interceptors.response.use(
  (res) => {
    const generation = (res.config as SessionRequest).authGeneration;
    if (generation !== undefined && generation !== authGeneration) throw sessionChanged();
    return res;
  },
  async (error: AxiosError) => {
    const original = error.config as SessionRequest | undefined;
    const generation = original?.authGeneration;
    if (generation !== undefined && generation !== authGeneration) throw sessionChanged();
    if (error.response?.status !== 401 || !original || generation === undefined || original.retried) {
      throw toApiError(error);
    }

    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    if (!refreshToken) throw toApiError(error);
    original.retried = true;
    const pending = refreshing ?? refreshAccessToken(refreshToken, generation);
    refreshing = pending;

    try {
      await pending;
      return request(original);
    } catch (refreshError) {
      if (generation === authGeneration && localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) === refreshToken) {
        invalidateAuthRequests();
        localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
        window.location.href = '/login';
      }
      throw toApiError(refreshError);
    } finally {
      if (refreshing === pending) refreshing = undefined;
    }
  },
);
