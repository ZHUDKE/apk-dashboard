import { baseApi } from '@/shared/api/baseApi';
import type { AnalysisJob, Paginated, Sample } from '@/shared/types/domain';

export const jobsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getJobs: build.query<AnalysisJob[], void>({
      query: () => '/jobs',
      providesTags: ['Jobs'],
    }),

    getJob: build.query<AnalysisJob, string>({
      query: (id) => `/jobs/${id}`,
      // Every polled job is written into the list cache, so the list stays in sync
      // without refetching the whole collection.
      async onQueryStarted(_id, { dispatch, queryFulfilled }) {
        try {
          const { data: job } = await queryFulfilled;
          dispatch(
            jobsApi.util.updateQueryData('getJobs', undefined, (draft) => {
              const index = draft.findIndex((j) => j.id === job.id);
              if (index >= 0) draft[index] = job;
            }),
          );
        } catch {
          // A failed poll keeps the previous state. The next tick tries again.
        }
      },
    }),

    createJob: build.mutation<AnalysisJob, { sha256: string }>({
      query: (body) => ({ url: '/jobs', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data: job } = await queryFulfilled;
          dispatch(
            jobsApi.util.updateQueryData('getJobs', undefined, (draft) => {
              draft.unshift(job);
            }),
          );
        } catch {
          // The form shows the mutation error.
        }
      },
    }),

    /** Hashes of known samples for the "Pick random" button. */
    getKnownHashes: build.query<string[], void>({
      query: () => ({ url: '/samples', params: { page: 1, pageSize: 100 } }),
      transformResponse: (response: Paginated<Sample>) => response.items.map((s) => s.sha256),
    }),
  }),
});

export const { useGetJobsQuery, useLazyGetJobQuery, useCreateJobMutation, useGetKnownHashesQuery } = jobsApi;
