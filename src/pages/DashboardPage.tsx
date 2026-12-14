import { useNavigate } from 'react-router';
import { SamplesTableContainer, StatsContainer } from '@/features/dashboard';
import styles from './pages.module.css';

export function DashboardPage() {
  const navigate = useNavigate();

  const openSample = (sha256: string) => {
    navigate(`/samples/${sha256}`);
  };

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Dashboard</h1>
          <p className={styles.subtitle}>Overview of the synthetic APK sample collection.</p>
        </div>
      </div>
      <StatsContainer />
      <SamplesTableContainer onSelectSample={openSample} />
    </div>
  );
}
