import { Link, useParams } from 'react-router';
import { SampleDetailsContainer } from '@/features/samples';
import { isSha256 } from '@/shared/lib/format';
import { EmptyState } from '@/shared/ui';
import styles from './pages.module.css';

export function SamplePage() {
  const { sha256 = '' } = useParams();

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <Link to="/dashboard">← Back to dashboard</Link>
          <h1>Sample details</h1>
          <p className={styles.subtitle}>Verdict, call graph and the features that influenced the synthetic score.</p>
        </div>
      </div>
      {isSha256(sha256) ? (
        <SampleDetailsContainer sha256={sha256.toLowerCase()} />
      ) : (
        <EmptyState title="Invalid SHA-256">The address must contain a 64 character hex hash.</EmptyState>
      )}
    </div>
  );
}
