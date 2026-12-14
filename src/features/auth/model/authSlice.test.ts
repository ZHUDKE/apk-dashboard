import { describe, expect, it } from 'vitest';
import type { User } from '@/shared/types/domain';
import { authReducer, credentialsReceived, loggedOut, type AuthState } from './authSlice';

const user: User = { id: 'u-admin', name: 'Dana Admin', email: 'admin@aitu.kz', role: 'admin' };

describe('authSlice', () => {
  it('stores token and user when credentials are received', () => {
    const initial: AuthState = { token: null, user: null };
    const state = authReducer(initial, credentialsReceived({ token: 'mock-token-u-admin', user }));
    expect(state).toEqual({ token: 'mock-token-u-admin', user });
  });

  it('clears the session on logout', () => {
    const state = authReducer({ token: 'mock-token-u-admin', user }, loggedOut());
    expect(state).toEqual({ token: null, user: null });
  });

  it('starts logged out when localStorage holds corrupted data', () => {
    window.localStorage.setItem('apk-dashboard.auth', '{not json');
    const state = authReducer(undefined, { type: '@@INIT' });
    expect(state).toEqual({ token: null, user: null });
    window.localStorage.clear();
  });
});
