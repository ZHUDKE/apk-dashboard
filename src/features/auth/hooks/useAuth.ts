import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/shared/hooks';
import { logout as logoutThunk, selectAuth } from '../model/authSlice';

export function useAuth() {
  const dispatch = useAppDispatch();
  const { token, user } = useAppSelector(selectAuth);
  const logout = useCallback(() => dispatch(logoutThunk()), [dispatch]);

  return {
    token,
    user,
    role: user?.role ?? null,
    isAuthenticated: token !== null,
    isAdmin: user?.role === 'admin',
    logout,
  };
}
