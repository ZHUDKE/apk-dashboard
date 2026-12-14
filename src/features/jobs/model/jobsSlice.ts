import { createSlice } from '@reduxjs/toolkit';
import type { AnalysisJob } from '@/shared/types/domain';
import { jobsApi } from '../api/jobsApi';
import { fetchJobHistory } from './fetchJobHistory';

export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface JobsState {
  history: {
    items: AnalysisJob[];
    status: RequestStatus;
    error: string | null;
  };
}

export type JobsRootState = { jobs: JobsState };

const initialState: JobsState = {
  history: { items: [], status: 'idle', error: null },
};

const isFinished = (job: AnalysisJob) => job.status === 'done' || job.status === 'failed';

const jobsSlice = createSlice({
  name: 'jobs',
  initialState,
  reducers: {
    historyCleared(state) {
      state.history = initialState.history;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchJobHistory.pending, (state) => {
        state.history.status = 'loading';
        state.history.error = null;
      })
      .addCase(fetchJobHistory.fulfilled, (state, action) => {
        state.history.status = 'succeeded';
        state.history.items = action.payload;
      })
      .addCase(fetchJobHistory.rejected, (state, action) => {
        // An aborted request (component unmounted) is not an error for the user.
        if (action.meta.aborted) {
          state.history.status = 'idle';
          return;
        }
        state.history.status = 'failed';
        state.history.error = action.payload ?? action.error.message ?? 'Unknown error';
      })
      // A slice can react to RTK Query actions too: a finished job is added to the loaded history.
      .addMatcher(jobsApi.endpoints.getJob.matchFulfilled, (state, action) => {
        const job = action.payload;
        if (state.history.status !== 'succeeded' || !isFinished(job)) return;
        if (state.history.items.some((j) => j.id === job.id)) return;
        state.history.items.unshift(job);
      });
  },
});

export const { historyCleared } = jobsSlice.actions;
export const jobsReducer = jobsSlice.reducer;

export const selectJobHistory = (state: JobsRootState) => state.jobs.history;
