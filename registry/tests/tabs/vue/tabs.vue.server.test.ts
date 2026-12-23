// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. This also proves the element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Tab from '../../../components/tabs/vue/tab.vue';
import TabList from '../../../components/tabs/vue/tab-list.vue';
import TabPanel from '../../../components/tabs/vue/tab-panel.vue';
import Tabs from '../../../components/tabs/vue/tabs.vue';

// One selected tab, one hidden tab and one hidden disabled tab.
function renderPage(props: Record<string, unknown> = { defaultValue: 'profile', class: 'account' }): Promise<string> {
  return renderToString(
    createSSRApp(() =>
      h(Tabs, props as never, () => [
        h(TabList, { 'aria-label': 'Account' }, () => [
          h(Tab, { value: 'profile' }, () => 'Profile'),
          h(Tab, { value: 'security' }, () => 'Security'),
          h(Tab, { value: 'billing', disabled: true }, () => 'Billing'),
        ]),
        h(TabPanel, { value: 'profile' }, () => 'Profile settings'),
        h(TabPanel, { value: 'security' }, () => 'Security settings'),
        h(TabPanel, { value: 'billing' }, () => 'Billing settings'),
      ]),
    ),
  );
}

describe('Tabs (Vue) on the server', () => {
  it('renders the tab list, every tab and every panel into the server HTML', async () => {
    const html = await renderPage();

    expect(html).toBe(
      '<artui-tabs class="account"><!--[-->' +
        '<div role="tablist" aria-orientation="horizontal" aria-label="Account"><!--[-->' +
        '<button id="v-0-tab-profile" type="button" role="tab" value="profile" aria-selected="true" tabindex="0"><!--[-->Profile<!--]--></button>' +
        '<button id="v-0-tab-security" type="button" role="tab" value="security" aria-selected="false" tabindex="-1"><!--[-->Security<!--]--></button>' +
        '<button id="v-0-tab-billing" type="button" role="tab" value="billing" aria-selected="false" aria-disabled="true" tabindex="-1"><!--[-->Billing<!--]--></button>' +
        '<!--]--></div>' +
        '<div role="tabpanel" aria-labelledby="v-0-tab-profile" data-value="profile"><!--[-->Profile settings<!--]--></div>' +
        '<div role="tabpanel" aria-labelledby="v-0-tab-security" data-value="security" hidden="until-found"><!--[-->Security settings<!--]--></div>' +
        '<div role="tabpanel" aria-labelledby="v-0-tab-billing" data-value="billing" hidden><!--[-->Billing settings<!--]--></div>' +
        '<!--]--></artui-tabs>',
    );
  });

  it('renders the selected panel without hidden', async () => {
    const html = await renderPage();

    expect(html).toContain('data-value="profile"><!--[-->');
  });

  it('renders a hidden panel with hidden="until-found"', async () => {
    const html = await renderPage();

    expect(html).toContain('data-value="security" hidden="until-found">');
  });

  it('renders the panel of a disabled tab with plain hidden', async () => {
    const html = await renderPage();

    expect(html).toContain('data-value="billing" hidden>');
  });

  it('renders the bound value, orientation and activation on the host', async () => {
    const html = await renderPage({ modelValue: 'security', orientation: 'vertical', activation: 'manual' });

    expect(html.startsWith('<artui-tabs value="security" orientation="vertical" activation="manual">')).toBe(true);
  });
});
