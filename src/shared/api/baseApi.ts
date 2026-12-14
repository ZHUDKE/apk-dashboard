import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

/** Structural view of the auth slice. shared cannot import the auth feature. */
interface StateWithToken {
  auth?: { token?: string | null };
}

export const API_TAGS = ['Stats', 'Samples', 'Jobs', 'Settings', 'Me'] as const;

/**
 * Single RTK Query API. Every feature extends it with `baseApi.injectEndpoints`
 * inside its own api/ folder, so there is one cache and one middleware.
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as StateWithToken).auth?.token;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: API_TAGS,
  endpoints: () => ({}),
});

/** Turns an RTK Query error into a short human readable message. */
export function getErrorMessage(error: unknown): string {
  if (!error || typeof error !== 'object') return 'Unknown error';
  if ('status' in error) {
    const data = (error as { data?: unknown }).data;
    if (data && typeof data === 'object' && 'message' in data) {
      return String((data as { message: unknown }).message);
    }
    return `Request failed with status ${String((error as { status: unknown }).status)}`;
  }
  if ('message' in error) return String((error as { message: unknown }).message);
  return 'Unknown error';
}
