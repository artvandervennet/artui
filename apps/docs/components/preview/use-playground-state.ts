'use client';

import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';

interface PlaygroundStore {
  values: Map<string, unknown>;
  listeners: Set<() => void>;
}

declare global {
  interface Window {
    __artuiPlaygroundStore?: PlaygroundStore;
  }
}

/** The docs page when this runs in its preview frame, otherwise this window. */
function getStoreWindow(): Window {
  try {
    if (window.parent !== window && window.parent.location.origin === window.location.origin) {
      return window.parent;
    }
  } catch {
    // A cross-origin parent: the page is framed by another site and keeps its own state.
  }
  return window;
}

function getStore(): PlaygroundStore {
  const owner = getStoreWindow();
  owner.__artuiPlaygroundStore ??= { values: new Map(), listeners: new Set() };
  return owner.__artuiPlaygroundStore;
}

/**
 * `useState` for a playground. The playground renders twice: on the docs page, for its
 * controls and code, and in the preview frame, for the component. Both read and write the same
 * value, kept on the docs page's window, so a control changes the preview and an event in the
 * preview changes the controls.
 *
 * `key` names the value: `'<component>:<name>'`, unique on the page.
 */
export function usePlaygroundState<T>(
  key: string,
  initial: T | (() => T),
): [T, Dispatch<SetStateAction<T>>] {
  const [initialValue] = useState(initial);

  const subscribe = useCallback((listener: () => void) => {
    const store = getStore();
    store.listeners.add(listener);
    return () => {
      store.listeners.delete(listener);
    };
  }, []);

  const value = useSyncExternalStore(
    subscribe,
    () => {
      const { values } = getStore();
      return values.has(key) ? (values.get(key) as T) : initialValue;
    },
    () => initialValue,
  );

  const setValue = useCallback<Dispatch<SetStateAction<T>>>(
    (next) => {
      const store = getStore();
      const previous = store.values.has(key) ? (store.values.get(key) as T) : initialValue;
      const resolved = typeof next === 'function' ? (next as (previous: T) => T)(previous) : next;
      if (Object.is(resolved, previous)) return;
      store.values.set(key, resolved);
      for (const listener of [...store.listeners]) {
        try {
          listener();
        } catch {
          // A listener of a frame that has gone away.
          store.listeners.delete(listener);
        }
      }
    },
    [key, initialValue],
  );

  // The docs page owns the value: when its playground leaves the page, the next visit starts
  // from the defaults again.
  useEffect(
    () => () => {
      if (getStoreWindow() === window) getStore().values.delete(key);
    },
    [key],
  );

  return [value, setValue];
}
