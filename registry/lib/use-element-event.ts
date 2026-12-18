import { useEffect, useRef } from 'react';

import type { RefObject } from 'react';

/**
 * Subscribes a React callback to a DOM event on a custom element.
 *
 * NOTE: React does not attach `on*` listeners to a server-rendered custom
 * element during hydration (facebook/react#35446), so the React layers bind
 * through an effect instead of a JSX prop.
 */
export function useElementEvent<E extends Event>(
  ref: RefObject<HTMLElement | null>,
  type: string,
  handler: ((event: E) => void) | undefined,
): void {
  const latestHandler = useRef(handler);
  useEffect(() => {
    latestHandler.current = handler;
  });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const listener = (event: Event): void => latestHandler.current?.(event as E);
    element.addEventListener(type, listener);
    return () => element.removeEventListener(type, listener);
  }, [ref, type]);
}

/** Calls `onOpenChange` with the new state each time the element fires `artui-open-change`. */
export function useOpenChange(
  ref: RefObject<HTMLElement | null>,
  onOpenChange: ((open: boolean) => void) | undefined,
): void {
  useElementEvent<CustomEvent<{ open: boolean }>>(
    ref,
    'artui-open-change',
    onOpenChange && ((event) => onOpenChange(event.detail.open)),
  );
}
