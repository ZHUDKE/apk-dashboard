import { createAsyncThunk } from '@reduxjs/toolkit';
import { selectAuthToken, type TokenContractState } from '@/shared/model/storeContract';
import type { AnalysisJob } from '@/shared/types/domain';

/**
 * The "manual" way of loading server data, kept on purpose next to RTK Query
 * to compare both approaches in the report. Here we write the request, the
 * error mapping and the three lifecycle states ourselves.
 */
export const fetchJobHistory = createAsyncThunk<AnalysisJob[], void, { rejectValue: string }>(
  'jobs/fetchHistory',
  async (_arg, { getState, rejectWithValue, signal }) => {
    // The thunk is typed without RootState (shared cannot see app), so the read contract is applied here.
    const token = selectAuthToken(getState() as TokenContractState);
    try {
      const response = await fetch('/api/jobs/history', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        return rejectWithValue(body?.message ?? `Request failed with status ${response.status}`);
      }
      return (await response.json()) as AnalysisJob[];
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Network error');
    }
  },
);
