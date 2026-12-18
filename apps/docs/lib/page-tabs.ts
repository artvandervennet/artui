/**
 * The tabs of a component page (components/docs/page-tabs.tsx). The open tab lives in
 * `data-page-tab` on <html>, so CSS alone hides the other panels ("Page tabs" in
 * app/global.css). Without JavaScript the attribute is never set and every panel shows.
 */

export const PAGE_TABS = { Usage: 'usage', API: 'api', Accessibility: 'accessibility' } as const;

export type PageTabLabel = keyof typeof PAGE_TABS;

export const DEFAULT_PAGE_TAB = PAGE_TABS.Usage;

/**
 * Runs in <head>, so the first paint already shows the right tab. `?tab=api` picks a tab. A hash
 * that names a heading wins: the script watches the page being parsed and, once that heading
 * arrives, opens the tab that holds it, before the browser scrolls to it.
 */
export const PAGE_TAB_SCRIPT = `(() => {
  const tabs = ${JSON.stringify(Object.values(PAGE_TABS))};
  const root = document.documentElement;
  const tab = new URLSearchParams(location.search).get('tab');
  root.dataset.pageTab = tabs.includes(tab) ? tab : ${JSON.stringify(DEFAULT_PAGE_TAB)};
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const observer = new MutationObserver(() => {
    const panel = document.getElementById(id)?.closest('[data-page-panel]');
    if (!panel) return;
    root.dataset.pageTab = panel.dataset.pagePanel;
    observer.disconnect();
  });
  observer.observe(root, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => observer.disconnect(), { once: true });
})();`;

/**
 * The tab each heading of an MDX page sits in, in source order: the same order as the page's
 * table of contents. Headings outside <PageTabs>, and every heading of a page without tabs,
 * get `undefined`.
 */
export function getHeadingTabs(markdown: string): (string | undefined)[] {
  const tabs: (string | undefined)[] = [];
  let tab: string | undefined;
  let isInFence = false;
  for (const line of markdown.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) isInFence = !isInFence;
    if (isInFence) continue;
    const label = /<PageTab label="([^"]+)"/.exec(line)?.[1];
    if (label && label in PAGE_TABS) tab = PAGE_TABS[label as PageTabLabel];
    else if (line.includes('</PageTabs>')) tab = undefined;
    else if (/^#{2,6}\s/.test(line)) tabs.push(tab);
  }
  return tabs;
}
