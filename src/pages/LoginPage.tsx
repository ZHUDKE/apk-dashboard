import { Navigate, useLocation } from 'react-router';
import { LoginContainer, useAuth } from '@/features/auth';
import styles from './LoginPage.module.css';

export function LoginPage() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  if (isAuthenticated) return <Navigate to={from} replace />;

  return (
    <div className={styles.wrap}>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <span className={styles.logo}>APK</span>
          <div>
            <h1>Malware Analysis Dashboard</h1>
            <p>Sign in to review samples, call graphs and analysis jobs.</p>
          </div>
        </div>
        <LoginContainer redirectTo={from} />
        <p className={styles.note}>
          Demo project. All samples, hashes and verdicts are synthetic and are not results of the thesis model.
        </p>
      </div>
    </div>
  );
}
