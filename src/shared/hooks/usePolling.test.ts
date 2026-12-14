import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePolling } from './usePolling';

describe('usePolling', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('calls the callback on every interval while enabled', () => {
    const callback = vi.fn();
    renderHook(() => usePolling(callback, 1000, true));
    vi.advanceTimersByTime(3500);
    expect(callback).toHaveBeenCalledTimes(3);
  });

  it('stops polling when the condition becomes false', () => {
    const callback = vi.fn();
    const { rerender } = renderHook(({ enabled }) => usePolling(callback, 1000, enabled), {
      initialProps: { enabled: true },
    });

    vi.advanceTimersByTime(2000);
    expect(callback).toHaveBeenCalledTimes(2);

    rerender({ enabled: false });
    vi.advanceTimersByTime(5000);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('does not start when disabled and stops on unmount', () => {
    const disabled = vi.fn();
    renderHook(() => usePolling(disabled, 1000, false));
    vi.advanceTimersByTime(3000);
    expect(disabled).not.toHaveBeenCalled();

    const enabled = vi.fn();
    const { unmount } = renderHook(() => usePolling(enabled, 1000, true));
    unmount();
    vi.advanceTimersByTime(3000);
    expect(enabled).not.toHaveBeenCalled();
  });
});
