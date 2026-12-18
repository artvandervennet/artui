import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';

import { PageTabList } from '@/components/docs/page-tab-list';
import { PAGE_TABS, type PageTabLabel } from '@/lib/page-tabs';

type PageTabProps = { label: PageTabLabel; children: ReactNode };

/**
 * Splits a component page into the tabs Usage, API and Accessibility, in that order.
 *
 *   <PageTabs>
 *   <PageTab label="Usage">…</PageTab>
 *   <PageTab label="API">…</PageTab>
 *   <PageTab label="Accessibility">…</PageTab>
 *   </PageTabs>
 *
 * Every panel is in the HTML; CSS shows the open one (see lib/page-tabs.ts). A link to a
 * heading in a closed tab opens that tab, so the table of contents and search still land.
 */
export function PageTabs({ children }: { children: ReactNode }) {
  const tabs = Children.toArray(children).map(toTab);
  const labels = Object.keys(PAGE_TABS);
  if (tabs.map((tab) => tab.label).join() !== labels.join()) {
    throw new Error(`<PageTabs> needs one <PageTab> each for ${labels.join(', ')}, in that order.`);
  }

  return (
    <div className="page-tabs">
      <PageTabList tabs={tabs.map(({ value, label }) => ({ value, label }))} />
      {tabs.map((tab) => (
        <section
          key={tab.value}
          id={`page-panel-${tab.value}`}
          role="tabpanel"
          aria-labelledby={`page-tab-${tab.value}`}
          data-page-panel={tab.value}
        >
          {tab.children}
        </section>
      ))}
    </div>
  );
}

/** One tab of <PageTabs>. It renders nothing itself: <PageTabs> reads its props. */
export function PageTab(_props: PageTabProps): never {
  throw new Error('<PageTab> must be a direct child of <PageTabs>.');
}

function toTab(child: ReactNode) {
  if (!isValidElement(child) || child.type !== PageTab) {
    throw new Error(
      '<PageTabs> holds something other than <PageTab>. Wrap each part in <PageTab label="…">.',
    );
  }
  const { label, children } = (child as ReactElement<PageTabProps>).props;
  return { value: PAGE_TABS[label], label, children };
}
