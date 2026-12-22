import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useIsOnline } from './useIsOnline';

const setOnline = (online: boolean) => {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    get: () => online,
  });
};

const fire = (type: 'online' | 'offline') => {
  act(() => {
    window.dispatchEvent(new Event(type));
  });
};

describe('useIsOnline', () => {
  beforeEach(() => setOnline(true));
  afterEach(() => vi.restoreAllMocks());

  it('reads navigator.onLine after hydration', () => {
    const { result } = renderHook(() => useIsOnline());
    expect(result.current).toBe(true);
  });

  it('updates when the browser goes offline and back online', () => {
    const { result } = renderHook(() => useIsOnline());

    setOnline(false);
    fire('offline');
    expect(result.current).toBe(false);

    setOnline(true);
    fire('online');
    expect(result.current).toBe(true);
  });
});
