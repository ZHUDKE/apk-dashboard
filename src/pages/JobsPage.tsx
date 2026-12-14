import { JobsContainer } from '@/features/jobs';
import styles from './pages.module.css';

export function JobsPage() {
  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Analysis jobs</h1>
          <p className={styles.subtitle}>
            Submit a hash, watch the job progress through polling and review finished analyses.
          </p>
        </div>
      </div>
      <JobsContainer />
    </div>
  );
}
