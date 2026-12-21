import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, defineComponent, h, ref } from 'vue';

import Tab from '../../../components/tabs/vue/tab.vue';
import TabList from '../../../components/tabs/vue/tab-list.vue';
import TabPanel from '../../../components/tabs/vue/tab-panel.vue';
import Tabs from '../../../components/tabs/vue/tabs.vue';
import { flush } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import type { App } from 'vue';

const TABS = 'artui-tabs > [role="tablist"] > [role="tab"]';
const PANELS = 'artui-tabs > [role="tabpanel"]';

function getTabs(root: ParentNode = document): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll<HTMLButtonElement>(TABS));
}

function getTab(index: number, root: ParentNode = document): HTMLButtonElement {
  return getTabs(root)[index] as HTMLButtonElement;
}

function getPanel(index: number, root: ParentNode = document): HTMLElement {
  return root.querySelectorAll<HTMLElement>(PANELS)[index] as HTMLElement;
}

function getShownStates(root: ParentNode = document): boolean[] {
  return Array.from(root.querySelectorAll(PANELS), (panel) => !panel.hasAttribute('hidden'));
}

function getSelectedStates(root: ParentNode = document): (string | null)[] {
  return getTabs(root).map((tab) => tab.getAttribute('aria-selected'));
}

function parseServerHtml(html: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

async function userClick(element: HTMLElement): Promise<void> {
  element.click();
  await flush();
}

async function pressKey(element: HTMLElement, key: string): Promise<void> {
  const user = userEvent.setup();
  element.focus();
  await user.keyboard(key);
  await flush();
}

// What the browser does when find-in-page matches text in a hidden panel.
async function revealByFindInPage(panel: HTMLElement): Promise<void> {
  panel.dispatchEvent(new Event('beforematch', { bubbles: true }));
  panel.removeAttribute('hidden');
  await flush();
}

interface AccountOptions {
  modelValue?: string;
  defaultValue?: string;
  orientation?: 'horizontal' | 'vertical';
  activation?: 'automatic' | 'manual';
  class?: string;
  'onUpdate:modelValue'?: (value: string) => void;
  isSecurityDisabled?: boolean;
}

function accountTabs({ isSecurityDisabled = false, ...options }: AccountOptions = {}) {
  const valueOptions = options.modelValue === undefined ? { defaultValue: options.defaultValue ?? 'profile' } : {};
  return () =>
    h(Tabs, { ...valueOptions, ...options } as never, () => [
      h(TabList, { 'aria-label': 'Account' }, () => [
        h(Tab, { value: 'profile' }, () => 'Profile'),
        h(Tab, { value: 'security', disabled: isSecurityDisabled }, () => 'Security'),
        h(Tab, { value: 'billing' }, () => ['Billing ', h('span', '2')]),
      ]),
      h(TabPanel, { value: 'profile' }, () => h('label', ['Name ', h('input', { name: 'name' })])),
      h(TabPanel, { value: 'security' }, () => 'Two-factor sign-in is on.'),
      h(TabPanel, { value: 'billing' }, () => 'No invoices yet.'),
    ]);
}

function letterTabs(values: string[], panelValues: string[] = values) {
  return () =>
    h(Tabs, { defaultValue: values[0] ?? '' }, () => [
      h(TabList, { 'aria-label': 'Letters' }, () => values.map((value) => h(Tab, { value }, () => value.toUpperCase()))),
      ...panelValues.map((value) => h(TabPanel, { value }, () => `Panel ${value}`)),
    ]);
}

describe('Tabs (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders each tab as a button in the tab list', async () => {
      await mountVue(accountTabs());

      expect(document.querySelectorAll('artui-tabs > [role="tablist"] > button[type="button"][role="tab"]')).toHaveLength(3);
    });

    it('names the tab list', async () => {
      await mountVue(accountTabs());

      expect(document.querySelector('[role="tablist"]')).toHaveAttribute('aria-label', 'Account');
    });

    it('names the tab list by aria-labelledby', async () => {
      await mountVue(() =>
        h(Tabs, { defaultValue: 'a' }, () => [
          h(TabList, { 'aria-labelledby': 'letters-heading' }, () => h(Tab, { value: 'a' }, () => 'A')),
          h(TabPanel, { value: 'a' }, () => 'Panel a'),
        ]),
      );

      expect(document.querySelector('[role="tablist"]')).toHaveAttribute('aria-labelledby', 'letters-heading');
    });

    it('puts the value on its tab', async () => {
      await mountVue(accountTabs());

      expect(getTab(1)).toHaveAttribute('value', 'security');
    });

    it('puts the value on its panel as data-value', async () => {
      await mountVue(accountTabs());

      expect(getPanel(1)).toHaveAttribute('data-value', 'security');
    });

    it('renders no aria-controls on a tab', async () => {
      await mountVue(accountTabs());

      expect(getTab(2)).not.toHaveAttribute('aria-controls');
    });

    it('renders no id on a panel', async () => {
      await mountVue(accountTabs());

      expect(getPanel(2)).not.toHaveAttribute('id');
    });

    it('names each panel after its own tab', async () => {
      await mountVue(accountTabs());

      expect(document.getElementById(getPanel(2).getAttribute('aria-labelledby') ?? '')).toBe(getTab(2));
    });

    it('marks a disabled tab aria-disabled, keeping it focusable', async () => {
      await mountVue(accountTabs({ isSecurityDisabled: true }));

      expect(getTab(1)).toHaveAttribute('aria-disabled', 'true');
    });

    it('writes orientation on the element', async () => {
      await mountVue(accountTabs({ orientation: 'vertical' }));

      expect(document.querySelector('artui-tabs')).toHaveAttribute('orientation', 'vertical');
    });

    it('writes activation on the element', async () => {
      await mountVue(accountTabs({ activation: 'manual' }));

      expect(document.querySelector('artui-tabs')).toHaveAttribute('activation', 'manual');
    });

    it('puts class on the element', async () => {
      await mountVue(accountTabs({ class: 'account' }));

      expect(document.querySelector('artui-tabs')).toHaveClass('account');
    });

    it('keeps the tab id when an id is passed to it anyway', async () => {
      await mountVue(() =>
        h(Tabs, { defaultValue: 'a' }, () => [
          h(TabList, { 'aria-label': 'Letters' }, () => h(Tab, { value: 'a', id: 'mine' as never }, () => 'A')),
          h(TabPanel, { value: 'a' }, () => 'Panel a'),
        ]),
      );

      expect(getPanel(0).getAttribute('aria-labelledby')).toBe(getTab(0).id);
    });

    // The config compiles the .vue files without `isCustomElement`, as a
    // consumer's would: a host tag Vue tried to resolve would warn here.
    it('mounts without a Vue warning', async () => {
      const { warnings } = await mountVue(accountTabs());

      expect(warnings).toEqual([]);
    });
  });

  describe('selecting', () => {
    it('shows the defaultValue panel', async () => {
      await mountVue(accountTabs({ defaultValue: 'security' }));

      expect(getShownStates()).toEqual([false, true, false]);
    });

    it('selects a tab on click', async () => {
      await mountVue(accountTabs());

      await userClick(getTab(2));

      expect(getShownStates()).toEqual([false, false, true]);
    });

    it('ArrowRight selects the next tab', async () => {
      await mountVue(accountTabs());

      await pressKey(getTab(0), '{ArrowRight}');

      expect(getSelectedStates()).toEqual(['false', 'true', 'false']);
    });

    it('ArrowRight only moves focus with manual activation', async () => {
      await mountVue(accountTabs({ activation: 'manual' }));

      await pressKey(getTab(0), '{ArrowRight}');

      expect(getSelectedStates()).toEqual(['true', 'false', 'false']);
    });

    it('does not select a disabled tab on click', async () => {
      await mountVue(accountTabs({ isSecurityDisabled: true }));

      await userClick(getTab(1));

      expect(getShownStates()).toEqual([true, false, false]);
    });

    it('selects the tab whose panel find-in-page reveals', async () => {
      await mountVue(accountTabs());

      await revealByFindInPage(getPanel(2));

      expect(getSelectedStates()).toEqual(['false', 'false', 'true']);
    });

    it('gives a panel without focusable content tabindex="0"', async () => {
      await mountVue(accountTabs({ defaultValue: 'security' }));

      expect(getPanel(1)).toHaveAttribute('tabindex', '0');
    });

    it('keeps a tab the user picked when the parent re-renders', async () => {
      const count = ref(0);
      await mountVue(() =>
        h('div', { 'data-count': count.value }, [
          h(Tabs, { defaultValue: 'a' }, () => [
            h(TabList, { 'aria-label': 'Letters' }, () => [h(Tab, { value: 'a' }, () => 'A'), h(Tab, { value: 'b' }, () => 'B')]),
            h(TabPanel, { value: 'a' }, () => 'Panel a'),
            h(TabPanel, { value: 'b' }, () => 'Panel b'),
          ]),
        ]),
      );
      await userClick(getTab(1));

      count.value += 1;
      await flush();

      expect(getShownStates()).toEqual([false, true]);
    });
  });

  describe('v-model', () => {
    it('shows the panel modelValue names', async () => {
      await mountVue(accountTabs({ modelValue: 'billing' }));

      expect(getShownStates()).toEqual([false, false, true]);
    });

    it('moves the selection when modelValue changes', async () => {
      const value = ref('profile');
      await mountVue(() =>
        h(Tabs, { modelValue: value.value }, () => [
          h(TabList, { 'aria-label': 'Letters' }, () => [h(Tab, { value: 'profile' }, () => 'P'), h(Tab, { value: 'billing' }, () => 'B')]),
          h(TabPanel, { value: 'profile' }, () => 'Panel p'),
          h(TabPanel, { value: 'billing' }, () => 'Panel b'),
        ]),
      );

      value.value = 'billing';
      await flush();

      expect(getShownStates()).toEqual([false, true]);
    });

    it('emits update:modelValue with the value the user selects', async () => {
      const handleUpdate = vi.fn();
      await mountVue(accountTabs({ 'onUpdate:modelValue': handleUpdate }));

      await userClick(getTab(2));

      expect(handleUpdate.mock.calls).toEqual([['billing']]);
    });

    it('follows the tab the user selects', async () => {
      const Controlled = defineComponent(() => {
        const value = ref('profile');
        return () =>
          h(Tabs, { modelValue: value.value, 'onUpdate:modelValue': (next: string) => (value.value = next) }, () => [
            h(TabList, { 'aria-label': 'Letters' }, () => [h(Tab, { value: 'profile' }, () => 'P'), h(Tab, { value: 'billing' }, () => 'B')]),
            h(TabPanel, { value: 'profile' }, () => 'Panel p'),
            h(TabPanel, { value: 'billing' }, () => 'Panel b'),
          ]);
      });
      await mountVue(Controlled);

      await userClick(getTab(1));

      expect(document.querySelector('artui-tabs')).toHaveAttribute('value', 'billing');
    });

    it('ignores the change event of nested tabs', async () => {
      const handleUpdate = vi.fn();
      await mountVue(() =>
        h(Tabs, { defaultValue: 'outer', 'onUpdate:modelValue': handleUpdate }, () => [
          h(TabList, { 'aria-label': 'Outer' }, () => h(Tab, { value: 'outer' }, () => 'Outer')),
          h(TabPanel, { value: 'outer' }, () => h(accountTabs())),
        ]),
      );
      const innerTab = document.querySelector<HTMLElement>('[value="billing"]') as HTMLElement;

      await userClick(innerTab);

      expect(handleUpdate).not.toHaveBeenCalled();
    });

    // A `value` attribute would select tabs behind the bound value's back.
    it('drops a value attribute instead of passing it to the host', async () => {
      await mountVue(() =>
        h(Tabs, { defaultValue: 'a', value: 'a' } as never, () => [
          h(TabList, { 'aria-label': 'Letters' }, () => h(Tab, { value: 'a' }, () => 'A')),
          h(TabPanel, { value: 'a' }, () => 'Panel a'),
        ]),
      );

      expect(document.querySelector('artui-tabs')).not.toHaveAttribute('value');
    });
  });

  describe('misuse reports', () => {
    it('logs nothing for correct use', async () => {
      await mountVue(accountTabs());

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('reports a tab without a panel', async () => {
      await mountVue(letterTabs(['a', 'b'], ['a']));

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-tabs> [WCAG 1.3.1]: Tab "b" has no panel. Add <div role="tabpanel" data-value="b"> after the tab list.',
      );
    });

    // vue-tsc cannot type slot content, so an empty name compiles in Vue.
    it('reports a tab without a name', async () => {
      await mountVue(() =>
        h(Tabs, { defaultValue: 'a' }, () => [
          h(TabList, { 'aria-label': 'Letters' }, () => h(Tab, { value: 'a' }, () => '')),
          h(TabPanel, { value: 'a' }, () => 'Panel a'),
        ]),
      );

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-tabs> [WCAG 4.1.2]: Tab "a" has no accessible name. Add text, aria-label or aria-labelledby.',
      );
    });

    it('throws when a part is rendered outside Tabs', async () => {
      await expect(mountVue(() => h(TabPanel, { value: 'a' }, () => 'Panel a'))).rejects.toThrow(
        '[artui] <TabPanel> must be rendered inside <Tabs>.',
      );
    });
  });

  describe('server rendering', () => {
    const hydratedApps: App[] = [];

    afterEach(() => {
      for (const app of hydratedApps.splice(0)) app.unmount();
    });

    it('marks the defaultValue tab selected in the server HTML', async () => {
      const html = parseServerHtml(await renderVueToString(accountTabs({ defaultValue: 'security' })));

      expect(getSelectedStates(html)).toEqual(['false', 'true', 'false']);
    });

    it('hides every other panel in the server HTML', async () => {
      const html = parseServerHtml(await renderVueToString(accountTabs({ defaultValue: 'security' })));

      expect(getShownStates(html)).toEqual([false, true, false]);
    });

    it('hides other panels with hidden="until-found" in the server HTML', async () => {
      const html = parseServerHtml(await renderVueToString(accountTabs()));

      expect(getPanel(2, html).getAttribute('hidden')).toBe('until-found');
    });

    it('hides the panel of a disabled tab with plain hidden in the server HTML', async () => {
      const html = parseServerHtml(await renderVueToString(accountTabs({ isSecurityDisabled: true })));

      expect(getPanel(1, html).getAttribute('hidden')).toBe('');
    });

    it('keeps the server selection when the element upgrades', async () => {
      const container = document.createElement('div');
      container.innerHTML = await renderVueToString(accountTabs({ defaultValue: 'billing' }));
      document.body.append(container);
      await flush();

      expect(getShownStates(container)).toEqual([false, false, true]);
    });

    it('hydrates without a mismatch', async () => {
      const { warnings } = await hydrateVue(accountTabs({ defaultValue: 'security', isSecurityDisabled: true }));

      expect(warnings).toEqual([]);
    });

    it('hydrates a controlled element without a mismatch', async () => {
      const { warnings } = await hydrateVue(accountTabs({ modelValue: 'billing' }));

      expect(warnings).toEqual([]);
    });

    it('hydrates without a console error', async () => {
      await hydrateVue(accountTabs({ defaultValue: 'security' }));

      expect(errorSpy).not.toHaveBeenCalled();
    });

    // In a production bundle Vue often hydrates in the same task as the
    // element's define, before the element's first update.
    it('hydrates without a mismatch when Vue runs before the element', async () => {
      const page = accountTabs({ defaultValue: 'security' });
      const container = document.createElement('div');
      document.body.append(container);
      const html = await renderVueToString(page);
      const warnings: string[] = [];
      const app = createSSRApp(page);
      app.config.warnHandler = (message) => {
        warnings.push(message);
      };
      hydratedApps.push(app);

      container.innerHTML = html;
      app.mount(container);
      await flush();

      expect(warnings).toEqual([]);
    });

    it('emits update:modelValue after hydration', async () => {
      const handleUpdate = vi.fn();
      await hydrateVue(accountTabs({ 'onUpdate:modelValue': handleUpdate }));

      await userClick(getTab(1));

      expect(handleUpdate.mock.calls).toEqual([['security']]);
    });
  });
});
