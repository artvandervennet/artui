/**
 * jsdom has no layout and no ResizeObserver. The table tests install this
 * stand-in, set the host's sizes and run the observers themselves.
 */

import { vi } from 'vitest';

import { flush } from '../helpers';

const observers: { callback: () => void }[] = [];

class FakeResizeObserver {
  callback: () => void;

  constructor(callback: () => void) {
    this.callback = callback;
    observers.push(this);
  }

  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

/** Call in `beforeEach`; `vi.unstubAllGlobals()` in `afterEach` removes it. */
export function installResizeObserver(): void {
  observers.length = 0;
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
}

/** Gives `host` these sizes, as layout would, and tells the observers. */
export async function resize(host: Element, scrollWidth: number, clientWidth: number): Promise<void> {
  Object.defineProperty(host, 'scrollWidth', { value: scrollWidth, configurable: true });
  Object.defineProperty(host, 'clientWidth', { value: clientWidth, configurable: true });
  for (const observer of observers) observer.callback();
  await flush();
}
