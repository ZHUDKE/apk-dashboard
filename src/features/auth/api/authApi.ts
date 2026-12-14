import { baseApi } from '@/shared/api/baseApi';
import type { LoginRequest, LoginResponse, User } from '@/shared/types/domain';
import { saveAuth } from '../model/authStorage';

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<LoginResponse, LoginRequest>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          saveAuth(data);
        } catch {
          // The error is shown by the login form through the mutation state.
        }
      },
    }),
    getMe: build.query<User, void>({
      query: () => '/auth/me',
      providesTags: ['Me'],
    }),
  }),
});

export const { useLoginMutation, useGetMeQuery } = authApi;
