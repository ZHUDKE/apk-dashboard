import { describe, expect, it } from 'vitest';
import {
  alertAdded,
  alertsCleared,
  alertsReducer,
  allAlertsRead,
  MAX_ALERTS,
  toastDismissed,
  type AlertsState,
} from './alertsSlice';

const empty: AlertsState = { items: [], toastIds: [] };

describe('alertsSlice', () => {
  it('adds an unread alert to the top of the list and shows it as a toast', () => {
    const first = alertsReducer(empty, alertAdded({ type: 'info', message: 'first' }));
    const second = alertsReducer(first, alertAdded({ type: 'success', message: 'second' }));

    expect(second.items.map((a) => a.message)).toEqual(['second', 'first']);
    expect(second.items[0]).toMatchObject({ type: 'success', read: false });
    expect(second.toastIds).toHaveLength(2);
  });

  it('marks all alerts as read and dismisses toasts without deleting alerts', () => {
    let state = alertsReducer(empty, alertAdded({ type: 'error', message: 'boom' }));
    const id = state.items[0]!.id;
    state = alertsReducer(state, allAlertsRead());
    state = alertsReducer(state, toastDismissed(id));

    expect(state.items[0]!.read).toBe(true);
    expect(state.toastIds).toEqual([]);
    expect(state.items).toHaveLength(1);
  });

  it('keeps at most MAX_ALERTS alerts and can be cleared', () => {
    let state = empty;
    for (let i = 0; i < MAX_ALERTS + 5; i += 1) state = alertsReducer(state, alertAdded({ type: 'info', message: `#${i}` }));
    expect(state.items).toHaveLength(MAX_ALERTS);
    expect(alertsReducer(state, alertsCleared())).toEqual(empty);
  });
});
