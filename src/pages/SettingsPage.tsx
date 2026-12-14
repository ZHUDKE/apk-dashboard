import { SettingsContainer } from '@/features/alerts';
import { useAuth } from '@/features/auth';
import styles from './pages.module.css';

export function SettingsPage() {
  // The page combines two features: auth decides the role, alerts owns the settings form.
  const { isAdmin } = useAuth();

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Settings</h1>
          <p className={styles.subtitle}>Shared analysis settings stored on the server.</p>
        </div>
      </div>
      <SettingsContainer readOnly={!isAdmin} />
    </div>
  );
}
