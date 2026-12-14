import { NavLink, Outlet } from 'react-router';
import { NotificationBellContainer, ToasterContainer, useSettingsSync } from '@/features/alerts';
import { UserMenuContainer } from '@/features/auth';
import { LastSampleLinkContainer } from '@/features/samples';
import styles from './AppLayout.module.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/jobs', label: 'Analysis jobs' },
  { to: '/settings', label: 'Settings' },
];

export function AppLayout() {
  useSettingsSync();

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.logo} aria-hidden="true">
            APK
          </span>
          <span>Malware Analysis</span>
        </div>
        <nav className={styles.nav} aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <LastSampleLinkContainer className={styles.recent} />
        <p className={styles.disclaimer}>
          All data is synthetic. It is not output of the thesis model.
        </p>
      </aside>
      <div className={styles.main}>
        <header className={styles.header}>
          <span className={styles.headerTitle}>Android APK classification by features and call graphs</span>
          <div className={styles.headerRight}>
            <NotificationBellContainer />
            <UserMenuContainer />
          </div>
        </header>
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
      <ToasterContainer />
    </div>
  );
}
