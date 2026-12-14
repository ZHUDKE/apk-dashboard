import type { LoginResponse, User } from '@/shared/types/domain';

const STORAGE_KEY = 'apk-dashboard.auth';

export interface StoredAuth {
  token: string | null;
  user: User | null;
}

const EMPTY: StoredAuth = { token: null, user: null };

function isUser(value: unknown): value is User {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.email === 'string' && (v.role === 'admin' || v.role === 'analyst');
}

/**
 * localStorage can throw (private mode, disabled storage, quota) and may hold
 * corrupted JSON. Every access is wrapped so the app falls back to a logged out state.
 */
export function loadAuth(): StoredAuth {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as { token?: unknown; user?: unknown };
    if (typeof parsed.token !== 'string' || !isUser(parsed.user)) return EMPTY;
    return { token: parsed.token, user: parsed.user };
  } catch {
    return EMPTY;
  }
}

export function saveAuth(auth: LoginResponse): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  } catch {
    // Storage is unavailable. The session still works until the tab is closed.
  }
}

export function clearAuth(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clean up.
  }
}
