import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AppThunkDispatch } from '@/shared/hooks';
import type { LoginResponse, User } from '@/shared/types/domain';
import { authApi } from '../api/authApi';
import { clearAuth, loadAuth } from './authStorage';

export interface AuthState {
  token: string | null;
  user: User | null;
}

export type AuthRootState = { auth: AuthState };

export function getInitialAuthState(): AuthState {
  return loadAuth();
}

const authSlice = createSlice({
  name: 'auth',
  initialState: getInitialAuthState,
  reducers: {
    credentialsReceived(state, action: PayloadAction<LoginResponse>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
    },
    loggedOut(state) {
      state.token = null;
      state.user = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(authApi.endpoints.login.matchFulfilled, (state, action) => {
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addMatcher(authApi.endpoints.getMe.matchFulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { credentialsReceived, loggedOut } = authSlice.actions;
export const authReducer = authSlice.reducer;

/** Clears persisted credentials, then the state. app/listeners reacts to `loggedOut`. */
export const logout = () => (dispatch: AppThunkDispatch) => {
  clearAuth();
  dispatch(loggedOut());
};

export const selectAuth = (state: AuthRootState) => state.auth;
export const selectToken = (state: AuthRootState) => state.auth.token;
export const selectCurrentUser = (state: AuthRootState) => state.auth.user;
export const selectIsAuthenticated = (state: AuthRootState) => state.auth.token !== null;
