import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';
import type { Alert } from '@/shared/types/domain';

export const MAX_ALERTS = 50;

export interface AlertsState {
  items: Alert[]; // newest first
  toastIds: string[]; // alerts currently shown as toasts
}

export type AlertsRootState = { alerts: AlertsState };

const initialState: AlertsState = { items: [], toastIds: [] };

const alertsSlice = createSlice({
  name: 'alerts',
  initialState,
  reducers: {
    alertAdded: {
      reducer(state, action: PayloadAction<Alert>) {
        state.items.unshift(action.payload);
        state.items = state.items.slice(0, MAX_ALERTS);
        state.toastIds.push(action.payload.id);
      },
      // prepare keeps the reducer pure: id and time are created before the action reaches it.
      prepare(payload: { type: Alert['type']; message: string }) {
        return {
          payload: {
            id: nanoid(),
            type: payload.type,
            message: payload.message,
            createdAt: new Date().toISOString(),
            read: false,
          },
        };
      },
    },
    alertRead(state, action: PayloadAction<string>) {
      const alert = state.items.find((a) => a.id === action.payload);
      if (alert) alert.read = true;
    },
    allAlertsRead(state) {
      state.items.forEach((a) => {
        a.read = true;
      });
    },
    toastDismissed(state, action: PayloadAction<string>) {
      state.toastIds = state.toastIds.filter((id) => id !== action.payload);
    },
    alertsCleared() {
      return initialState;
    },
  },
});

export const { alertAdded, alertRead, allAlertsRead, toastDismissed, alertsCleared } = alertsSlice.actions;
export const alertsReducer = alertsSlice.reducer;

export const selectAlerts = (state: AlertsRootState) => state.alerts.items;
export const selectUnreadCount = (state: AlertsRootState) => state.alerts.items.filter((a) => !a.read).length;
export const selectToastIds = (state: AlertsRootState) => state.alerts.toastIds;
