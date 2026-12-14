import { formatDateTime, shortHash } from '@/shared/lib/format';
import type { AnalysisJob } from '@/shared/types/domain';
import { EmptyState } from '@/shared/ui';
import { JobResult } from './JobResult';
import { JobStatusBadge } from './JobStatusBadge';
import styles from './jobs.module.css';

export function JobsList({ jobs }: { jobs: AnalysisJob[] }) {
  if (jobs.length === 0) {
    return <EmptyState title="No jobs in this session">Submit a SHA-256 above to start an analysis.</EmptyState>;
  }

  return (
    <ul className={styles.jobList}>
      {jobs.map((job) => (
        <li key={job.id} className={styles.jobItem}>
          <div className={styles.jobHead}>
            <span className="mono" title={job.sha256}>
              {shortHash(job.sha256, 12, 6)}
            </span>
            <JobStatusBadge status={job.status} />
          </div>
          <div
            className={styles.progress}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={job.progress}
            aria-label={`Progress of job ${job.id}`}
          >
            <span
              className={`${styles.progressBar} ${job.status === 'failed' ? styles.progressFailed : ''}`}
              style={{ width: `${job.progress}%` }}
            />
          </div>
          <div className={styles.jobMeta}>
            <JobResult job={job} />
            <span className={styles.muted}>
              {job.progress}% · started {formatDateTime(job.createdAt)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
