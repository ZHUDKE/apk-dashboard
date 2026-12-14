import { useAppSelector, usePolling } from '@/shared/hooks';
import { selectPollingIntervalMs } from '@/shared/model/storeContract';
import type { AnalysisJob } from '@/shared/types/domain';
import { useLazyGetJobQuery } from '../api/jobsApi';

export const isJobActive = (job: Pick<AnalysisJob, 'status'>) => job.status === 'queued' || job.status === 'processing';

/**
 * Polls GET /api/jobs/:id until the job is done or failed.
 * The interval comes from the settings owned by another feature, read through a shared selector.
 */
export function useJobPolling(job: Pick<AnalysisJob, 'id' | 'status'>): void {
  const intervalMs = useAppSelector(selectPollingIntervalMs);
  const [fetchJob, { isFetching }] = useLazyGetJobQuery();

  usePolling(
    () => {
      // Skip a tick while the previous request is still running.
      if (!isFetching) void fetchJob(job.id);
    },
    intervalMs,
    isJobActive(job),
  );
}
