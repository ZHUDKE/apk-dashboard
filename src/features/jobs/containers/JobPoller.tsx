import type { AnalysisJob } from '@/shared/types/domain';
import { useJobPolling } from '../hooks/useJobPolling';

/** Renders nothing. One instance per active job keeps that job polled. */
export function JobPoller({ job }: { job: Pick<AnalysisJob, 'id' | 'status'> }) {
  useJobPolling(job);
  return null;
}
