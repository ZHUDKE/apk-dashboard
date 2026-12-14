import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { alertsReducer, settingsReducer } from '@/features/alerts';
import { authReducer } from '@/features/auth';
import { jobsReducer } from '@/features/jobs';
import { selectionReducer } from '@/features/samples';
import { baseApi } from '@/shared/api/baseApi';
import { createAppListenerMiddleware } from './listeners';

/**
 * The state keys used here are part of the contract in shared/model/storeContract.ts.
 * Renaming a key means updating that contract too.
 */
const rootReducer = combineReducers({
  [baseApi.reducerPath]: baseApi.reducer,
  auth: authReducer,
  jobs: jobsReducer,
  selection: selectionReducer,
  alerts: alertsReducer,
  settings: settingsReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function makeStore(preloadedState?: Partial<RootState>) {
  const listenerMiddleware = createAppListenerMiddleware();
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().prepend(listenerMiddleware.middleware).concat(baseApi.middleware),
  });
  setupListeners(store.dispatch);
  return store;
}

export const store = makeStore();

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
