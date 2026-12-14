import { useEffect, useRef } from 'react';

/**
 * Calls `callback` every `intervalMs` while `enabled` is true.
 * Polling stops as soon as `enabled` becomes false or the component unmounts.
 * The latest callback is always used, so callers do not need to memoize it.
 */
export function usePolling(callback: () => void, intervalMs: number, enabled: boolean): void {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled || intervalMs <= 0) return undefined;
    const id = window.setInterval(() => savedCallback.current(), intervalMs);
    return () => window.clearInterval(id);
  }, [enabled, intervalMs]);
}
