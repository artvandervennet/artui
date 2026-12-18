/** Shared helpers for the custom element tests and the tests of their React layers. */

import { act, within } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import type { BoundFunctions, queries } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { Root } from 'react-dom/client';

/** Replaces the page body with `html` and returns the first match for `selector`. */
export async function mount<T extends HTMLElement = HTMLElement>(
  html: string,
  selector: string,
): Promise<T> {
  document.body.innerHTML = html;
  await flush();
  return document.body.querySelector(selector) as T;
}

/** Lets the elements' queued updates and mutation observers run. */
export async function flush(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/** Waits until the page has drawn a frame and the task after it has run. */
export async function nextFrame(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

/** Testing Library queries inside `host`'s shadow root, which `screen` does not search. */
export function withinShadow(host: Element): BoundFunctions<typeof queries> {
  return within(host.shadowRoot as unknown as HTMLElement);
}

/**
 * Puts the server HTML of `ui` on the page in a new container and lets the
 * elements upgrade it, as they do when their modules load before React hydrates.
 */
export async function renderServerHtml(ui: ReactElement): Promise<HTMLElement> {
  const container = document.createElement('div');
  container.innerHTML = renderToString(ui);
  document.body.append(container);
  await flush();
  return container;
}

export interface HydrateOptions {
  /** Server HTML already on the page; rendered with `renderServerHtml` when left out. */
  container?: HTMLElement;
  /** Receives the errors React recovers from; left out, React reports them itself. */
  onRecoverableError?: (error: unknown) => void;
}

/** Hydrates the server HTML of `ui` and returns its container and root. */
export async function hydrate(
  ui: ReactElement,
  { container, onRecoverableError }: HydrateOptions = {},
): Promise<{ container: HTMLElement; root: Root }> {
  const target = container ?? (await renderServerHtml(ui));
  let root: Root | undefined;
  await act(async () => {
    root = hydrateRoot(target, ui, { onRecoverableError });
  });
  return { container: target, root: root as Root };
}
