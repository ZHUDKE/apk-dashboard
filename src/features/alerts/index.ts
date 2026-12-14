// Public API of the alerts feature (notifications and user settings).
export { settingsApi } from './api/settingsApi';
export {
  alertsReducer,
  alertAdded,
  alertRead,
  allAlertsRead,
  alertsCleared,
  toastDismissed,
  selectAlerts,
  selectUnreadCount,
  type AlertsState,
} from './model/alertsSlice';
export { settingsReducer, settingsReset, selectSettings, type SettingsState } from './model/settingsSlice';
export { useSettingsSync } from './hooks/useSettingsSync';
export { ToasterContainer } from './containers/ToasterContainer';
export { NotificationBellContainer } from './containers/NotificationBellContainer';
export { SettingsContainer } from './containers/SettingsContainer';
