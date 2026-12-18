/**
 * jsdom has no IntersectionObserver or ResizeObserver. These fakes record
 * what the element observes and let a test say what the browser would
 * report. Call `installFakeObservers()` in `beforeEach`.
 */

import { vi } from 'vitest';

export class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];

  readonly observed = new Set<Element>();
  readonly options: IntersectionObserverInit | undefined;
  #callback: IntersectionObserverCallback;
  #isConnected = true;

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.#callback = callback;
    this.options = options;
    FakeIntersectionObserver.instances.push(this);
  }

  observe(target: Element): void {
    this.observed.add(target);
  }

  unobserve(target: Element): void {
    this.observed.delete(target);
  }

  disconnect(): void {
    this.observed.clear();
    this.#isConnected = false;
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  /** Reports these targets entering (true) or leaving (false) the observed area. */
  report(changes: Array<[Element, boolean]>): void {
    if (!this.#isConnected) return;
    const entries = changes
      .filter(([target]) => this.observed.has(target))
      .map(([target, isIntersecting]) => ({ target, isIntersecting }) as IntersectionObserverEntry);
    if (entries.length > 0) this.#callback(entries, this as unknown as IntersectionObserver);
  }
}

export class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];

  readonly observed = new Set<Element>();
  #callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.#callback = callback;
    FakeResizeObserver.instances.push(this);
  }

  observe(target: Element): void {
    this.observed.add(target);
  }

  unobserve(target: Element): void {
    this.observed.delete(target);
  }

  disconnect(): void {
    this.observed.clear();
  }

  /** Reports a size change of `target`, if this observer watches it. */
  report(target: Element): void {
    if (!this.observed.has(target)) return;
    this.#callback([], this as unknown as ResizeObserver);
  }
}

export function installFakeObservers(): void {
  FakeIntersectionObserver.instances = [];
  FakeResizeObserver.instances = [];
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
}

/** Tells the observers of a reading band (those with a rootMargin) that these sections entered or left it. */
export function reportIntersections(changes: Array<[Element, boolean]>): void {
  for (const observer of FakeIntersectionObserver.instances) {
    if (observer.options?.rootMargin) observer.report(changes);
  }
}

/** Tells the observers of the whole viewport (no rootMargin) that these sections came into or left view. */
export function reportInView(changes: Array<[Element, boolean]>): void {
  for (const observer of FakeIntersectionObserver.instances) {
    if (!observer.options?.rootMargin) observer.report(changes);
  }
}

/** Tells every ResizeObserver that watches `target` that it changed size. */
export function reportResize(target: Element): void {
  for (const observer of FakeResizeObserver.instances) observer.report(target);
}
