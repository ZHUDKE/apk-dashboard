import { baseApi } from '@/shared/api/baseApi';
import type { CallGraph, FeatureImportance, Sample } from '@/shared/types/domain';

export const samplesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getSample: build.query<Sample, string>({
      query: (sha256) => `/samples/${sha256}`,
      providesTags: (_result, _error, sha256) => [{ type: 'Samples', id: sha256 }],
    }),
    getCallGraph: build.query<CallGraph, string>({
      query: (sha256) => `/samples/${sha256}/graph`,
    }),
    getFeatureImportance: build.query<FeatureImportance[], string>({
      query: (sha256) => `/samples/${sha256}/importance`,
    }),
  }),
});

export const { useGetSampleQuery, useGetCallGraphQuery, useGetFeatureImportanceQuery } = samplesApi;
