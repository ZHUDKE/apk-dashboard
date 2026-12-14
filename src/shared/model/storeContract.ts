import type { Role, Settings } from '../types/domain';

/**
 * Shared selectors form the read contract between features.
 * A feature that needs data owned by another feature uses these selectors
 * instead of importing the other feature. Only the state keys are shared,
 * the slices themselves stay private to their features.
 */
export interface SettingsContractState {
  settings: { values: Settings };
}

export interface AuthContractState {
  auth: { user: { role: Role } | null };
}

export const selectConfidenceThreshold = (state: SettingsContractState): number =>
  state.settings.values.confidenceThreshold;

export const selectPollingIntervalMs = (state: SettingsContractState): number =>
  state.settings.values.pollingIntervalMs;

export const selectNotificationsEnabled = (state: SettingsContractState): boolean =>
  state.settings.values.notificationsEnabled;

export const selectCurrentRole = (state: AuthContractState): Role | null =>
  state.auth.user?.role ?? null;

export const DEFAULT_SETTINGS: Settings = {
  confidenceThreshold: 0.7,
  pollingIntervalMs: 1000,
  notificationsEnabled: true,
};
