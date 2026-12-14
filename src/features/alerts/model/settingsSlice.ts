import { createSlice } from '@reduxjs/toolkit';
import { DEFAULT_SETTINGS } from '@/shared/model/storeContract';
import type { Settings } from '@/shared/types/domain';
import { settingsApi } from '../api/settingsApi';

export interface SettingsState {
  values: Settings;
  loadedFromServer: boolean;
}

export type SettingsRootState = { settings: SettingsState };

const initialState: SettingsState = { values: DEFAULT_SETTINGS, loadedFromServer: false };

/**
 * Settings live in a plain slice so other features can read them synchronously
 * through the shared selectors. The slice is filled from the server responses.
 */
const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    settingsReset() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder.addMatcher(
      (action) =>
        settingsApi.endpoints.getSettings.matchFulfilled(action) ||
        settingsApi.endpoints.updateSettings.matchFulfilled(action),
      (state, action: { payload: Settings }) => {
        state.values = action.payload;
        state.loadedFromServer = true;
      },
    );
  },
});

export const { settingsReset } = settingsSlice.actions;
export const settingsReducer = settingsSlice.reducer;

export const selectSettings = (state: SettingsRootState) => state.settings.values;
