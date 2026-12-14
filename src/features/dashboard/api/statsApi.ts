import { baseApi } from '@/shared/api/baseApi';
import type { DashboardStats, Paginated, Sample, SamplesQuery } from '@/shared/types/domain';

export const statsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** `simulateFailure` asks the mock server for a 500 so the error state can be demonstrated. */
    getStats: build.query<DashboardStats, boolean>({
      query: (simulateFailure) => (simulateFailure ? '/stats?fail=1' : '/stats'),
      providesTags: ['Stats'],
    }),
    getSamples: build.query<Paginated<Sample>, SamplesQuery>({
      query: ({ verdict = '', family = '', q = '', page = 1, pageSize = 10 }) => ({
        url: '/samples',
        params: { verdict, family, q, page, pageSize },
      }),
      providesTags: ['Samples'],
    }),
  }),
});

export const { useGetStatsQuery, useGetSamplesQuery } = statsApi;
