import { createListenerMiddleware } from '@reduxjs/toolkit';

/**
 * Cross-feature reactions live here, in the app layer, because only app
 * is allowed to know about several features at once.
 */
export const listenerMiddleware = createListenerMiddleware();

let registered = false;

export function registerAppListeners(): void {
  if (registered) return;
  registered = true;
}
