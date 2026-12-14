import { useState } from 'react';
import { formatDateTime } from '@/shared/lib/format';
import type { Alert } from '@/shared/types/domain';
import { Button } from '@/shared/ui';
import styles from './alerts.module.css';

export interface NotificationBellProps {
  alerts: Alert[];
  unreadCount: number;
  onMarkAllRead: () => void;
  onClear: () => void;
}

export function NotificationBell({ alerts, unreadCount, onMarkAllRead, onClear }: NotificationBellProps) {
  const [open, setOpen] = useState(false);

  const toggle = () => {
    // Opening the panel counts as reading the notifications.
    if (open && unreadCount > 0) onMarkAllRead();
    setOpen((v) => !v);
  };

  return (
    <div className={styles.bellWrap}>
      <button
        type="button"
        className={styles.bell}
        onClick={toggle}
        aria-expanded={open}
        aria-label={`Notifications, ${unreadCount} unread`}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            d="M12 3a6 6 0 0 0-6 6v3.5L4.5 16h15L18 12.5V9a6 6 0 0 0-6-6Zm0 18a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 21Z"
            fill="currentColor"
          />
        </svg>
        {unreadCount > 0 && <span className={styles.counter}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>
      {open && (
        <div className={styles.panel} role="dialog" aria-label="Notifications">
          <div className={styles.panelHeader}>
            <strong>Notifications</strong>
            <div className={styles.panelActions}>
              <Button variant="ghost" size="sm" onClick={onMarkAllRead} disabled={unreadCount === 0}>
                Mark all read
              </Button>
              <Button variant="ghost" size="sm" onClick={onClear} disabled={alerts.length === 0}>
                Clear
              </Button>
            </div>
          </div>
          {alerts.length === 0 ? (
            <p className={styles.panelEmpty}>No notifications yet.</p>
          ) : (
            <ul className={styles.panelList}>
              {alerts.map((alert) => (
                <li key={alert.id} className={alert.read ? '' : styles.unread}>
                  <span className={`${styles.dot} ${styles[`dot_${alert.type}`]}`} aria-hidden="true" />
                  <span>
                    {alert.message}
                    <small>{formatDateTime(alert.createdAt)}</small>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
