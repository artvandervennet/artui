/** Shared setup for the scheme tests. */

import { vi } from 'vitest';

/**
 * Puts jsdom's localStorage on the global. Node 25 and later define their
 * own `localStorage` global, which stays undefined unless Node is started
 * with a storage file, and it hides the one jsdom provides. Undo with
 * `vi.unstubAllGlobals()`.
 */
export function useJsdomStorage(): void {
  const { jsdom } = globalThis as unknown as { jsdom: { window: Window } };
  vi.stubGlobal('localStorage', jsdom.window.localStorage);
}

/** Clears what a test left on `<html>`, in `<head>` and in storage. */
export function resetPage(): void {
  document.body.innerHTML = '';
  document.head.innerHTML = '';
  localStorage.clear();
  for (const name of ['data-scheme', 'data-mode']) document.documentElement.removeAttribute(name);
  vi.unstubAllGlobals();
}
