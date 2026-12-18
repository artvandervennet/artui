/** Shared helpers for the tests of the Vue layers. */

import { afterEach } from 'vitest';
import { createApp, createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';

import { flush } from './helpers';

import type { App, Component } from 'vue';

export interface MountedVueApp {
  container: HTMLElement;
  app: App;
  /** What Vue warned about: unresolved components, hydration mismatches, invalid props. */
  warnings: string[];
}

const mountedApps = new Set<App>();

// As Testing Library does for React: no app outlives its test.
afterEach(() => {
  for (const app of mountedApps) app.unmount();
  mountedApps.clear();
});

/** Mounts `component` in a new container on the page and lets the elements upgrade it. */
export async function mountVue(component: Component): Promise<MountedVueApp> {
  const container = appendContainer();
  return start(createApp(component), container);
}

/** The server HTML of `component`, as `vue/server-renderer` makes it. */
export function renderVueToString(component: Component): Promise<string> {
  return renderToString(createSSRApp(component));
}

/**
 * Puts the server HTML of `component` on the page, lets the elements upgrade
 * it, as they do when their modules load before Vue hydrates, then hydrates it.
 */
export async function hydrateVue(component: Component): Promise<MountedVueApp> {
  const container = appendContainer();
  container.innerHTML = await renderVueToString(component);
  await flush();
  return start(createSSRApp(component), container);
}

function appendContainer(): HTMLElement {
  const container = document.createElement('div');
  document.body.append(container);
  return container;
}

async function start(app: App, container: HTMLElement): Promise<MountedVueApp> {
  const warnings: string[] = [];
  app.config.warnHandler = (message) => {
    warnings.push(message);
  };
  app.mount(container);
  mountedApps.add(app);
  await flush();
  return { container, app, warnings };
}
