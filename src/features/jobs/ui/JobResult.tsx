import { formatPercent } from '@/shared/lib/format';
import type { AnalysisJob } from '@/shared/types/domain';
import styles from './jobs.module.css';

export function JobResult({ job }: { job: AnalysisJob }) {
  if (job.status === 'failed') return <span className={styles.error}>{job.error ?? 'Analysis failed'}</span>;
  if (!job.result) return <span className={styles.muted}>Waiting for result</span>;
  const { verdict, family, confidence } = job.result;
  return (
    <span>
      <strong className={verdict === 'malware' ? styles.malware : styles.benign}>{verdict}</strong>
      {family ? ` · ${family}` : ''} · {formatPercent(confidence)}
    </span>
  );
}
