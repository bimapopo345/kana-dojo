'use client';
import { useSyncExternalStore } from 'react';

function subscribe(callback: () => void): () => void {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

// The server (and the first client render, which must match the server HTML)
// always assumes online; the real value is read after hydration.
const getServerSnapshot = (): boolean => true;
const getSnapshot = (): boolean => navigator.onLine;

/**
 * Tracks `navigator.onLine` without breaking hydration.
 *
 * Reading `navigator.onLine` during render is unsafe: Node.js 21+ defines a
 * global `navigator` without `onLine`, so the server renders "offline" while
 * the browser renders "online" and React discards the whole tree.
 */
export function useIsOnline(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
