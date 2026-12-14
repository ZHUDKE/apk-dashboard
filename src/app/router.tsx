import { createBrowserRouter, Navigate } from 'react-router';
import { RequireAuth } from '@/features/auth';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { AppLayout } from './layout/AppLayout';

/**
 * Heavy pages are loaded on demand. Recharts and React Flow end up in their own
 * chunks, so the login screen does not download chart and graph code.
 */
export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', lazy: async () => ({ Component: (await import('@/pages/DashboardPage')).DashboardPage }) },
      { path: 'jobs', lazy: async () => ({ Component: (await import('@/pages/JobsPage')).JobsPage }) },
      { path: 'samples/:sha256', lazy: async () => ({ Component: (await import('@/pages/SamplePage')).SamplePage }) },
      { path: 'settings', lazy: async () => ({ Component: (await import('@/pages/SettingsPage')).SettingsPage }) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
], {
  // "/" locally, "/apk-dashboard/" on GitHub Pages.
  basename: import.meta.env.BASE_URL,
});
