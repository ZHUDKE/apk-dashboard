import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Spinner } from '@/shared/ui';
import { useGetMeQuery } from '../api/authApi';
import { useAuth } from '../hooks/useAuth';

/** Route guard. Without a token the user is sent to /login and comes back afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  // A token without a cached user, for example after an old session, is checked with /auth/me.
  const { isLoading } = useGetMeQuery(undefined, { skip: !isAuthenticated || user !== null });

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (isLoading || !user) return <Spinner label="Checking session…" />;
  return <>{children}</>;
}
