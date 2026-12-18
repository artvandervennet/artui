/**
 * The framework a visitor reads the examples in. The choice lives in
 * `data-framework` on <html>, so CSS alone decides which example shows
 * (see "Framework examples" in app/global.css). The values are the ones
 * `framework` takes in components.json.
 */

export const FRAMEWORKS = ['html', 'react', 'vue', 'svelte', 'angular'] as const;

export type Framework = (typeof FRAMEWORKS)[number];

export const FRAMEWORK_LABELS: Record<Framework, string> = {
  html: 'HTML',
  react: 'React',
  vue: 'Vue',
  svelte: 'Svelte',
  angular: 'Angular',
};

/** Shown when nothing is stored, and without JavaScript. */
export const DEFAULT_FRAMEWORK: Framework = 'html';

const STORAGE_KEY = 'artui-framework';
const URL_PARAM = 'framework';

/**
 * Runs in <head>, before the body is parsed, so the first paint already shows
 * the visitor's examples. `?framework=vue` wins over the stored choice and
 * replaces it, so a link can carry the choice. The menus are parsed after
 * this script, so it also sets their value as they arrive; React does not
 * reset a <select> when it hydrates.
 */
export const FRAMEWORK_SCRIPT = `(() => {
  const frameworks = ${JSON.stringify(FRAMEWORKS)};
  const root = document.documentElement;
  let framework = new URLSearchParams(location.search).get(${JSON.stringify(URL_PARAM)});
  try {
    if (frameworks.includes(framework)) localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, framework);
    else framework = localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
  } catch {}
  root.dataset.framework = frameworks.includes(framework) ? framework : ${JSON.stringify(DEFAULT_FRAMEWORK)};
  const observer = new MutationObserver(() => {
    for (const select of document.querySelectorAll('select[data-framework-select]')) select.value = root.dataset.framework;
  });
  observer.observe(root, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => observer.disconnect(), { once: true });
})();`;

const listeners = new Set<() => void>();

export function isFramework(value: unknown): value is Framework {
  return (FRAMEWORKS as readonly unknown[]).includes(value);
}

export function getFramework(): Framework {
  const { framework } = document.documentElement.dataset;
  return isFramework(framework) ? framework : DEFAULT_FRAMEWORK;
}

/** What the server renders. The <head> script corrects the page before it paints. */
export function getServerFramework(): Framework {
  return DEFAULT_FRAMEWORK;
}

export function subscribeToFramework(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setFramework(framework: Framework): void {
  const anchor = findScrollAnchor();
  const anchorTop = anchor?.getBoundingClientRect().top;

  document.documentElement.dataset.framework = framework;
  try {
    localStorage.setItem(STORAGE_KEY, framework);
  } catch {
    // Storage can be off. The choice then lasts until the next full page load.
  }
  updateUrlParam(framework);

  // Examples above the reading position change height with the framework.
  // Keep the first element still on screen where it was, so the text being
  // read does not move. `instant`, because Gesso turns on smooth scrolling
  // for <html>, which would make the page glide instead of stay.
  if (anchor && anchorTop !== undefined) {
    window.scrollBy({ top: anchor.getBoundingClientRect().top - anchorTop, behavior: 'instant' });
  }
  for (const listener of listeners) listener();
}

/** The first element of the page body still in view that is shown for every framework. */
function findScrollAnchor(): Element | undefined {
  // The sticky top bar, and the table-of-contents strip under it on narrower screens, cover the
  // top of the page. An element hidden under them is not what is being read: if an example lay
  // between it and the text below the bar, keeping it still would move that text.
  const bars = document.querySelectorAll('#nd-subnav, [data-toc-popover]');
  const coveredTo = Math.max(0, ...Array.from(bars, (bar) => bar.getBoundingClientRect().bottom));
  const candidates = document.querySelectorAll('#nd-page :is(h2, h3, h4, p, figure, table)');
  return Array.from(candidates).find(
    (element) =>
      !element.closest('[data-framework-variant], [data-framework-fallback]') &&
      element.getBoundingClientRect().bottom > coveredTo,
  );
}

// A shared link keeps `?framework=`; without this, a reload would undo the menu.
function updateUrlParam(framework: Framework): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(URL_PARAM)) return;
  url.searchParams.set(URL_PARAM, framework);
  window.history.replaceState(null, '', url);
}
