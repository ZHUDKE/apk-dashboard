import { useGetSettingsQuery } from '../api/settingsApi';

/** Loads settings from the server once the user is inside the app. */
export function useSettingsSync(): void {
  useGetSettingsQuery();
}
