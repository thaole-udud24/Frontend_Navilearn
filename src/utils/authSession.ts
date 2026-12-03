import { STORAGE_KEYS } from '@/constants/storageKeys';

interface StoredAuthSession {
  id: string;
  accessToken: string | null;
  refreshToken: string | null;
}

let tabSessionId: string | null = null;

export function getTabSessionId() {
  return tabSessionId;
}

export function bindTabSession(id: string | null) {
  tabSessionId = id;
}

function tokenSessionId(token: string | null) {
  if (!token) return undefined;
  try {
    const payload = token.split('.')[1];
    const claims: { sid?: unknown } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof claims.sid === 'string' && claims.sid) return claims.sid;
  } catch {
    // The API still verifies legacy credentials before the account is restored.
  }
  return undefined;
}

export function readAuthSession(): StoredAuthSession | null {
  const stored = localStorage.getItem(STORAGE_KEYS.AUTH_SESSION);
  if (stored !== null) {
    try {
      const session: StoredAuthSession = JSON.parse(stored);
      if (typeof session.id === 'string' && typeof session.accessToken === 'string' && typeof session.refreshToken === 'string') {
        return session;
      }
    } catch {
      // Ignore invalid browser storage.
    }
    return null;
  }

  const accessToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  const legacyToken = refreshToken ?? accessToken;
  if (!legacyToken) return null;
  const accessSessionId = tokenSessionId(accessToken);
  const refreshSessionId = tokenSessionId(refreshToken);
  if (accessSessionId && refreshSessionId && accessSessionId !== refreshSessionId) return null;
  return { id: `legacy:${accessSessionId ?? refreshSessionId ?? legacyToken}`, accessToken, refreshToken };
}

function removeLegacyCredentials() {
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
}

export function saveAuthSession(session: StoredAuthSession) {
  localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session));
  removeLegacyCredentials();
}

export function clearAuthSession() {
  removeLegacyCredentials();
  localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
}
