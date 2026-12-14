import { useAppDispatch, useAppSelector } from '@/shared/hooks';
import { alertsCleared, allAlertsRead, selectAlerts, selectUnreadCount } from '../model/alertsSlice';
import { NotificationBell } from '../ui/NotificationBell';

export function NotificationBellContainer() {
  const dispatch = useAppDispatch();
  const alerts = useAppSelector(selectAlerts);
  const unreadCount = useAppSelector(selectUnreadCount);

  return (
    <NotificationBell
      alerts={alerts}
      unreadCount={unreadCount}
      onMarkAllRead={() => dispatch(allAlertsRead())}
      onClear={() => dispatch(alertsCleared())}
    />
  );
}
