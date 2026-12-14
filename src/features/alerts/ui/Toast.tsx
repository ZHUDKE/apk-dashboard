import { useEffect } from 'react';
import type { Alert } from '@/shared/types/domain';
import styles from './alerts.module.css';

export interface ToastProps {
  alert: Alert;
  onDismiss: (id: string) => void;
  autoHideMs?: number;
}

export function Toast({ alert, onDismiss, autoHideMs = 6000 }: ToastProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(alert.id), autoHideMs);
    return () => window.clearTimeout(timer);
  }, [alert.id, autoHideMs, onDismiss]);

  return (
    <div className={`${styles.toast} ${styles[`toast_${alert.type}`]}`} role="status">
      <span>{alert.message}</span>
      <button type="button" className={styles.close} onClick={() => onDismiss(alert.id)} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}

export function ToastStack({ alerts, onDismiss }: { alerts: Alert[]; onDismiss: (id: string) => void }) {
  return (
    <div className={styles.toastStack} aria-live="polite">
      {alerts.map((alert) => (
        <Toast key={alert.id} alert={alert} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
