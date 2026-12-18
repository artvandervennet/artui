'use client';

import { TOCProvider } from 'fumadocs-ui/layouts/notebook/page/slots/toc';
import { type ComponentProps, useMemo, useSyncExternalStore } from 'react';

import { DEFAULT_PAGE_TAB } from '@/lib/page-tabs';

export type TabTocItem = ComponentProps<typeof TOCProvider>['toc'][number] & { tab?: string };

/**
 * The table of contents of a page with <PageTabs> lists only the open tab's headings. Items
 * carry the tab they sit in (see getHeadingTabs in lib/page-tabs.ts); items without one, and
 * every item of a page without tabs, always show.
 */
export function PageTabTocProvider({ toc, ...props }: ComponentProps<typeof TOCProvider>) {
  const active = useSyncExternalStore(subscribe, getActiveTab, () => DEFAULT_PAGE_TAB);
  const items = useMemo(
    () => (toc as TabTocItem[]).filter((item) => !item.tab || item.tab === active),
    [toc, active],
  );
  return <TOCProvider toc={items} {...props} />;
}

function getActiveTab() {
  return document.documentElement.dataset.pageTab ?? DEFAULT_PAGE_TAB;
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['data-page-tab'] });
  return () => observer.disconnect();
}
