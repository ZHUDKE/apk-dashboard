import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/shared/hooks';
import { selectAlerts, selectToastIds, toastDismissed } from '../model/alertsSlice';
import { selectSettings } from '../model/settingsSlice';
import { ToastStack } from '../ui/Toast';

export function ToasterContainer() {
  const dispatch = useAppDispatch();
  const alerts = useAppSelector(selectAlerts);
  const toastIds = useAppSelector(selectToastIds);
  const { notificationsEnabled } = useAppSelector(selectSettings);
  const dismiss = useCallback((id: string) => dispatch(toastDismissed(id)), [dispatch]);

  if (!notificationsEnabled) return null;
  const toasts = alerts.filter((a) => toastIds.includes(a.id)).slice(0, 4);
  return <ToastStack alerts={toasts} onDismiss={dismiss} />;
}
