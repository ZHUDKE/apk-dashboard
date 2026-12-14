import type { Role, Settings } from '../types/domain';

/**
 * Shared selectors form the read contract between features.
 * A feature that needs data owned by another feature uses these selectors
 * instead of importing the other feature. Only the state keys are shared,
 * the slices themselves stay private to their features.
 */
export const DEFAULT_SETTINGS: Settings = {
  confidenceThreshold: 0.7,
  pollingIntervalMs: 1000,
  notificationsEnabled: true,
};

/** Optional, so a store without the settings slice (for example in tests) falls back to defaults. */
export interface SettingsContractState {
  settings?: { values: Settings };
}

export interface AuthContractState {
  auth: { user: { role: Role } | null };
}

export const selectConfidenceThreshold = (state: SettingsContractState): number =>
  state.settings?.values.confidenceThreshold ?? DEFAULT_SETTINGS.confidenceThreshold;

export const selectPollingIntervalMs = (state: SettingsContractState): number =>
  state.settings?.values.pollingIntervalMs ?? DEFAULT_SETTINGS.pollingIntervalMs;

export const selectNotificationsEnabled = (state: SettingsContractState): boolean =>
  state.settings?.values.notificationsEnabled ?? DEFAULT_SETTINGS.notificationsEnabled;

export const selectCurrentRole = (state: AuthContractState): Role | null =>
  state.auth.user?.role ?? null;

export interface TokenContractState {
  auth: { token: string | null };
}

/** Used by code that calls the API without RTK Query, for example createAsyncThunk. */
export const selectAuthToken = (state: TokenContractState): string | null => state.auth.token;
