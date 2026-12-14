import { createListenerMiddleware } from '@reduxjs/toolkit';
import { alertAdded, alertsCleared, settingsReset } from '@/features/alerts';
import { loggedOut } from '@/features/auth';
import { jobsApi } from '@/features/jobs';
import { clearSelection } from '@/features/samples';
import { baseApi } from '@/shared/api/baseApi';

/**
 * Cross-feature reactions. Only the app layer may know several features at once,
 * so jobs and alerts never import each other: jobs reports a finished job through
 * its RTK Query action, and this file turns it into an alert.
 *
 * A factory is used so every store, including stores created in tests, gets its own
 * middleware and its own memory of already reported jobs.
 */
export function createAppListenerMiddleware() {
  const listenerMiddleware = createListenerMiddleware();
  const reportedJobIds = new Set<string>();

  // 1 and 2. Job finished or failed -> alert.
  listenerMiddleware.startListening({
    matcher: jobsApi.endpoints.getJob.matchFulfilled,
    effect: (action, api) => {
      const job = action.payload;
      if (job.status !== 'done' && job.status !== 'failed') return;
      // Two polls can overlap near the end of a job. Report each job only once.
      if (reportedJobIds.has(job.id)) return;
      reportedJobIds.add(job.id);

      if (job.status === 'done') {
        const label = job.result?.verdict === 'malware' ? (job.result.family ?? 'malware') : 'benign';
        api.dispatch(alertAdded({ type: 'success', message: `Analysis finished: ${label}` }));
      } else {
        api.dispatch(alertAdded({ type: 'error', message: `Analysis failed: ${job.error ?? 'unknown error'}` }));
      }
    },
  });

  // 3. Logout -> forget everything that belonged to the previous user.
  listenerMiddleware.startListening({
    actionCreator: loggedOut,
    effect: (_action, api) => {
      api.dispatch(baseApi.util.resetApiState());
      api.dispatch(clearSelection());
      api.dispatch(alertsCleared());
      api.dispatch(settingsReset());
      reportedJobIds.clear();
    },
  });

  return listenerMiddleware;
}
