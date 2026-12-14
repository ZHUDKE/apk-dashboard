import { describe, expect, it } from 'vitest';
import { credentialsReceived, logout } from '@/features/auth';
import { jobsApi } from '@/features/jobs';
import { selectSample } from '@/features/samples';
import type { AnalysisJob } from '@/shared/types/domain';
import { makeStore } from './store';

const baseJob: AnalysisJob = {
  id: 'job-1',
  sha256: 'c'.repeat(64),
  status: 'processing',
  createdAt: '2026-12-01T10:00:00.000Z',
  finishedAt: null,
  progress: 40,
  result: null,
  error: null,
};

const doneJob: AnalysisJob = {
  ...baseJob,
  status: 'done',
  progress: 100,
  finishedAt: '2026-12-01T10:00:10.000Z',
  result: { verdict: 'malware', family: 'Anatsa', confidence: 0.93 },
};

describe('app listeners', () => {
  it('creates an alert when jobsApi receives a job in status done', async () => {
    const store = makeStore();

    // upsertQueryData goes through the same fulfilled action as a real poll.
    await store.dispatch(jobsApi.util.upsertQueryData('getJob', baseJob.id, baseJob));
    expect(store.getState().alerts.items).toHaveLength(0);

    await store.dispatch(jobsApi.util.upsertQueryData('getJob', doneJob.id, doneJob));
    const alerts = store.getState().alerts.items;
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ type: 'success', message: 'Analysis finished: Anatsa', read: false });
  });

  it('creates an error alert for a failed job and reports each job once', async () => {
    const store = makeStore();
    const failed: AnalysisJob = { ...baseJob, id: 'job-2', status: 'failed', progress: 100, error: 'Timeout' };

    await store.dispatch(jobsApi.util.upsertQueryData('getJob', failed.id, failed));
    await store.dispatch(jobsApi.util.upsertQueryData('getJob', failed.id, failed));

    const alerts = store.getState().alerts.items;
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ type: 'error', message: 'Analysis failed: Timeout' });
  });

  it('resets the API cache and the selected sample on logout', async () => {
    const store = makeStore();
    store.dispatch(
      credentialsReceived({
        token: 'mock-token-u-admin',
        user: { id: 'u-admin', name: 'Dana Admin', email: 'admin@aitu.kz', role: 'admin' },
      }),
    );
    store.dispatch(selectSample('d'.repeat(64)));
    await store.dispatch(jobsApi.util.upsertQueryData('getJob', baseJob.id, baseJob));
    expect(Object.keys(store.getState().api.queries)).not.toHaveLength(0);

    store.dispatch(logout());

    expect(store.getState().auth.token).toBeNull();
    expect(store.getState().selection.selectedSha256).toBeNull();
    expect(store.getState().api.queries).toEqual({});
  });
});
