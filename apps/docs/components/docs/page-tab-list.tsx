'use client';

import { type KeyboardEvent, useLayoutEffect, useState } from 'react';

import { DEFAULT_PAGE_TAB, PAGE_TABS } from '@/lib/page-tabs';

type PageTabOption = { value: string; label: string };

/**
 * The tab buttons of <PageTabs>. Selecting a tab writes it to `data-page-tab` on <html>, which
 * CSS reads, and to `?tab=` in the URL, so a reload or a shared link opens the same tab. A link
 * to a heading in a closed tab (the table of contents, search, a pasted URL) opens that tab.
 */
export function PageTabList({ tabs }: { tabs: PageTabOption[] }) {
  // The server renders the default tab; the layout effect below corrects it before paint.
  const [active, setActive] = useState<string>(DEFAULT_PAGE_TAB);

  useLayoutEffect(() => {
    const root = document.documentElement;

    function show(value: string) {
      root.dataset.pageTab = value;
      setActive(value);
    }

    function getTabForHash(hash: string) {
      const id = decodeURIComponent(hash.slice(1));
      const panel = id
        ? document.getElementById(id)?.closest<HTMLElement>('[data-page-panel]')
        : null;
      return panel?.dataset.pagePanel;
    }

    function getTabForUrl() {
      const param = new URLSearchParams(location.search).get('tab');
      const values: string[] = Object.values(PAGE_TABS);
      return (
        getTabForHash(location.hash) ?? (param && values.includes(param) ? param : DEFAULT_PAGE_TAB)
      );
    }

    // After a soft navigation the <head> script has not run for this page, so read the URL here.
    show(getTabForUrl());

    // Capture phase: the tab opens before the link's own scroll looks for the heading.
    function handleClick(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest('a[href*="#"]') : null;
      if (!(link instanceof HTMLAnchorElement) || link.pathname !== location.pathname) return;
      const tab = getTabForHash(link.hash);
      if (tab && tab !== root.dataset.pageTab) show(tab);
    }

    // The URL changed without a click: Next's router after a search result, the address bar,
    // the back button. Next changes the URL while React commits, where a state update is not
    // allowed, so the update waits for a microtask. A URL for another page is not ours to read.
    const pathname = location.pathname;
    function handleUrlChange() {
      queueMicrotask(() => {
        if (location.pathname !== pathname) return;
        const tab = getTabForUrl();
        if (tab === root.dataset.pageTab) return;
        show(tab);
        const id = decodeURIComponent(location.hash.slice(1));
        if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
      });
    }

    const navigation = (window as { navigation?: EventTarget }).navigation;
    document.addEventListener('click', handleClick, true);
    window.addEventListener('hashchange', handleUrlChange);
    window.addEventListener('popstate', handleUrlChange);
    navigation?.addEventListener('currententrychange', handleUrlChange);
    return () => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('hashchange', handleUrlChange);
      window.removeEventListener('popstate', handleUrlChange);
      navigation?.removeEventListener('currententrychange', handleUrlChange);
    };
  }, []);

  function select(value: string) {
    document.documentElement.dataset.pageTab = value;
    setActive(value);
    const url = new URL(location.href);
    if (value === DEFAULT_PAGE_TAB) url.searchParams.delete('tab');
    else url.searchParams.set('tab', value);
    url.hash = '';
    window.history.replaceState(null, '', url);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((tab) => tab.value === active);
    const last = tabs.length - 1;
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    const target = next === undefined ? undefined : tabs[next];
    if (!target) return;
    event.preventDefault();
    select(target.value);
    document.getElementById(`page-tab-${target.value}`)?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label="Page sections"
      className="page-tabs-list not-prose"
      onKeyDown={handleKeyDown}
    >
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          id={`page-tab-${tab.value}`}
          aria-controls={`page-panel-${tab.value}`}
          aria-selected={tab.value === active}
          tabIndex={tab.value === active ? 0 : -1}
          onClick={() => select(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
