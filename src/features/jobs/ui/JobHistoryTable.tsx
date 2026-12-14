import { formatDateTime, shortHash } from '@/shared/lib/format';
import type { AnalysisJob } from '@/shared/types/domain';
import { EmptyState, ErrorState, Spinner } from '@/shared/ui';
import { JobResult } from './JobResult';
import { JobStatusBadge } from './JobStatusBadge';
import styles from './jobs.module.css';

export interface JobHistoryTableProps {
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  items: AnalysisJob[];
  error: string | null;
  onRetry: () => void;
}

export function JobHistoryTable({ status, items, error, onRetry }: JobHistoryTableProps) {
  if (status === 'idle' || status === 'loading') return <Spinner label="Loading job history…" />;
  if (status === 'failed') return <ErrorState title="Could not load history" message={error ?? 'Unknown error'} onRetry={onRetry} />;
  if (items.length === 0) return <EmptyState title="No finished jobs yet" />;

  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Job</th>
            <th>SHA-256</th>
            <th>Status</th>
            <th>Result</th>
            <th>Finished</th>
          </tr>
        </thead>
        <tbody>
          {items.map((job) => (
            <tr key={job.id}>
              <td className="mono">{job.id}</td>
              <td className="mono" title={job.sha256}>
                {shortHash(job.sha256)}
              </td>
              <td>
                <JobStatusBadge status={job.status} />
              </td>
              <td>
                <JobResult job={job} />
              </td>
              <td>{formatDateTime(job.finishedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
