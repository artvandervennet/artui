import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, defineComponent, h, ref } from 'vue';

import Accordion from '../../../components/accordion/vue/accordion.vue';
import AccordionHeader from '../../../components/accordion/vue/accordion-header.vue';
import AccordionItem from '../../../components/accordion/vue/accordion-item.vue';
import AccordionPanel from '../../../components/accordion/vue/accordion-panel.vue';
import AccordionTrigger from '../../../components/accordion/vue/accordion-trigger.vue';
import { flush } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import type { App, Component } from 'vue';
import type { HeadingLevel } from '../../../components/accordion/vue/accordion.vue';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TRIGGERS = 'artui-accordion > :is(h2, h3, h4, h5, h6) > button';
const PANELS = 'artui-accordion > [data-value]';

function getTriggers(): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>(TRIGGERS));
}

function getTrigger(index: number): HTMLButtonElement {
  return getTriggers()[index] as HTMLButtonElement;
}

function getPanels(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(PANELS));
}

function getPanel(index: number): HTMLElement {
  return getPanels()[index] as HTMLElement;
}

function getOpenStates(root: ParentNode = document): boolean[] {
  return Array.from(root.querySelectorAll(PANELS), (panel) => !panel.hasAttribute('hidden'));
}

function parseServerHtml(html: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

// A real click: the button runs its --toggle command, the element answers
// it, and Vue renders whatever the listeners changed.
async function userToggle(trigger: HTMLElement): Promise<void> {
  trigger.click();
  await flush();
}

async function pressKey(trigger: HTMLElement, key: string): Promise<void> {
  const user = userEvent.setup();
  trigger.focus();
  await user.keyboard(key);
  await flush();
}

// What the browser does when find-in-page matches text in a closed panel.
async function revealByFindInPage(panel: HTMLElement): Promise<void> {
  panel.dispatchEvent(new Event('beforematch', { bubbles: true }));
  panel.removeAttribute('hidden');
  await flush();
}

/** Puts the server HTML of `component` on the page and lets the element upgrade it. */
async function renderServerHtml(component: Component): Promise<HTMLElement> {
  const container = document.createElement('div');
  container.innerHTML = await renderVueToString(component);
  document.body.append(container);
  await flush();
  return container;
}

interface ItemOptions {
  disabled?: boolean;
  class?: string;
}

function item(value: string, title: string, content: string, options: ItemOptions = {}) {
  return h(AccordionItem, { value, ...options }, () => [
    h(AccordionHeader, null, () => h(AccordionTrigger, null, () => title)),
    h(AccordionPanel, null, () => content),
  ]);
}

const basicItems = () => [item('item-a', 'Section A', 'Panel A content'), item('item-b', 'Section B', 'Panel B content')];

// h() does not infer Accordion's mode parameter as a template does, so the
// fixtures name it: `Accordion<'multiple'>` types the handler per mode.

interface BasicOptions {
  headingLevel?: HeadingLevel;
  defaultValue?: string;
  'onUpdate:modelValue'?: (value: string) => void;
}

function basicAccordion({ headingLevel = 3, ...options }: BasicOptions = {}) {
  return () => h(Accordion<'single'>, { headingLevel, ...options }, basicItems);
}

interface MultipleOptions {
  defaultValue?: string[];
  'onUpdate:modelValue'?: (value: string[]) => void;
}

function multipleAccordion(options: MultipleOptions = {}) {
  return () => h(Accordion<'multiple'>, { headingLevel: 3, type: 'multiple', ...options }, basicItems);
}

function threeItemAccordion({ isMiddleDisabled = false } = {}) {
  return () =>
    h(Accordion, { headingLevel: 3 }, () => [
      item('a', 'A', 'Panel A'),
      item('b', 'B', 'Panel B', { disabled: isMiddleDisabled }),
      item('c', 'C', 'Panel C'),
    ]);
}

function styledAccordion() {
  return () =>
    h(Accordion, { headingLevel: 3 }, () =>
      h(AccordionItem, { value: 'a', class: 'faq-item' }, () => [
        h(AccordionHeader, { class: 'faq-heading' }, () => h(AccordionTrigger, { class: 'faq-trigger' }, () => 'A')),
        h(AccordionPanel, { class: 'faq-panel' }, () => 'Panel A'),
      ]),
    );
}

// The same string as accordion.vue.server.test.ts, which renders the SSR build.
const SERVER_HTML =
  '<artui-accordion type="single" class="faq"><!--[--><!--[-->' +
  '<h3 class="faq-item"><!--[--><button type="button" commandfor="v-0-panel" command="--toggle" aria-expanded="true"><!--[-->Shipping<!--]--></button><!--]--></h3>' +
  '<div id="v-0-panel" data-value="shipping" tabindex="-1" class="faq-item"><!--[-->Orders ship within two days.<!--]--></div><!--]--><!--[-->' +
  '<h3><!--[--><button type="button" commandfor="v-1-panel" command="--toggle" aria-expanded="false"><!--[-->Returns<!--]--></button><!--]--></h3>' +
  '<div id="v-1-panel" data-value="returns" tabindex="-1" hidden="until-found"><!--[-->Return within 30 days.<!--]--></div><!--]--><!--[-->' +
  '<h3><!--[--><button type="button" commandfor="v-2-panel" command="--toggle" aria-expanded="false" aria-disabled="true"><!--[-->Gift wrap<!--]--></button><!--]--></h3>' +
  '<div id="v-2-panel" data-value="gift-wrap" tabindex="-1" hidden><!--[-->Not available this season.<!--]--></div><!--]--><!--]--></artui-accordion>';

function serverPage() {
  return () =>
    h(Accordion, { headingLevel: 3, defaultValue: 'shipping', class: 'faq' }, () => [
      item('shipping', 'Shipping', 'Orders ship within two days.', { class: 'faq-item' }),
      item('returns', 'Returns', 'Return within 30 days.'),
      item('gift-wrap', 'Gift wrap', 'Not available this season.', { disabled: true }),
    ]);
}

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

describe('Accordion (Vue)', () => {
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

  // -------------------------------------------------------------------------
  // Markup
  // -------------------------------------------------------------------------

  it('renders each trigger as a button inside the heading', async () => {
    await mountVue(basicAccordion());

    expect(document.querySelectorAll('artui-accordion > h3 > button[type="button"]')).toHaveLength(2);
  });

  it('renders heading at the level specified by headingLevel', async () => {
    await mountVue(basicAccordion({ headingLevel: 4 }));

    expect(document.querySelectorAll('artui-accordion > h4 > button')).toHaveLength(2);
  });

  it('does not write headingLevel onto the accordion element', async () => {
    await mountVue(basicAccordion({ headingLevel: 4 }));

    expect(document.querySelector('artui-accordion')).not.toHaveAttribute('heading-level');
  });

  it('puts each panel right after its heading', async () => {
    await mountVue(basicAccordion());

    expect(getTrigger(1).parentElement?.nextElementSibling).toBe(getPanel(1));
  });

  it("points each trigger's commandfor at its own panel", async () => {
    await mountVue(basicAccordion());

    expect(document.getElementById(getTrigger(1).getAttribute('commandfor') ?? '')).toBe(getPanel(1));
  });

  it('gives each trigger the --toggle command', async () => {
    await mountVue(basicAccordion());

    expect(getTrigger(0)).toHaveAttribute('command', '--toggle');
  });

  it('puts the item value on its panel', async () => {
    await mountVue(basicAccordion());

    expect(getPanel(1)).toHaveAttribute('data-value', 'item-b');
  });

  // The config compiles the .vue files without `isCustomElement`, as a
  // consumer's would: a host tag Vue tried to resolve would warn here, and
  // so would a class on the item's fragment.
  it('mounts without a Vue warning', async () => {
    const { warnings } = await mountVue(styledAccordion());

    expect(warnings).toEqual([]);
  });

  // -------------------------------------------------------------------------
  // Opening and closing
  // -------------------------------------------------------------------------

  it('single-mode: opening a second item closes the first', async () => {
    await mountVue(basicAccordion());

    await userToggle(getTrigger(0));
    await userToggle(getTrigger(1));

    expect(getTriggers().map((trigger) => trigger.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
  });

  it('multiple-mode: opening a second item does not close the first', async () => {
    await mountVue(multipleAccordion());

    await userToggle(getTrigger(0));
    await userToggle(getTrigger(1));

    expect(getTriggers().map((trigger) => trigger.getAttribute('aria-expanded'))).toEqual(['true', 'true']);
  });

  it('Enter opens the focused item', async () => {
    await mountVue(basicAccordion());

    await pressKey(getTrigger(0), '{Enter}');

    expect(getOpenStates()).toEqual([true, false]);
  });

  it('Space opens the focused item', async () => {
    await mountVue(basicAccordion());

    await pressKey(getTrigger(0), ' ');

    expect(getOpenStates()).toEqual([true, false]);
  });

  it('Enter on an open trigger toggles closed without focus moving away', async () => {
    await mountVue(basicAccordion());

    await pressKey(getTrigger(0), '{Enter}');
    await pressKey(getTrigger(0), '{Enter}');

    expect(document.activeElement).toBe(getTrigger(0));
  });

  it('Space on an open trigger toggles closed without focus moving away', async () => {
    await mountVue(basicAccordion());

    await pressKey(getTrigger(0), ' ');
    await pressKey(getTrigger(0), ' ');

    expect(document.activeElement).toBe(getTrigger(0));
  });

  it('ArrowDown does not toggle any panel', async () => {
    await mountVue(threeItemAccordion());

    await pressKey(getTrigger(0), '{ArrowDown}');

    expect(getOpenStates()).toEqual([false, false, false]);
  });

  it('user-initiated expand keeps focus on the trigger', async () => {
    await mountVue(basicAccordion());
    getTrigger(0).focus();

    await userToggle(getTrigger(0));

    expect(document.activeElement).toBe(getTrigger(0));
  });

  it('closed panel is hidden', async () => {
    await mountVue(basicAccordion());

    expect(getOpenStates()).toEqual([false, false]);
  });

  it('hides a closed panel with hidden=until-found once the element runs', async () => {
    await mountVue(basicAccordion());

    expect(getPanel(0)).toHaveAttribute('hidden', 'until-found');
  });

  it('defaultValue opens the matching item', async () => {
    await mountVue(basicAccordion({ defaultValue: 'item-b' }));

    expect(getOpenStates()).toEqual([false, true]);
  });

  it('opens the item whose panel find-in-page reveals', async () => {
    await mountVue(basicAccordion());

    await revealByFindInPage(getPanel(1));

    expect(getTrigger(1)).toHaveAttribute('aria-expanded', 'true');
  });

  // -------------------------------------------------------------------------
  // Semantics
  // -------------------------------------------------------------------------

  it('panel has no role=region', async () => {
    await mountVue(threeItemAccordion());

    expect(document.querySelectorAll('[role="region"]')).toHaveLength(0);
  });

  it('panel has no role=region when accordion has more than 6 items', async () => {
    const values = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    await mountVue(() =>
      h(Accordion, { headingLevel: 3 }, () =>
        values.map((value) =>
          h(AccordionItem, { key: value, value }, () => [
            h(AccordionHeader, null, () => h(AccordionTrigger, { 'aria-label': `Section ${value}` })),
            h(AccordionPanel, null, () => `Panel ${value}`),
          ]),
        ),
      ),
    );

    expect(document.querySelectorAll('[role="region"]')).toHaveLength(0);
  });

  it('panel has tabIndex=-1', async () => {
    await mountVue(basicAccordion());

    expect(getPanel(0)).toHaveAttribute('tabindex', '-1');
  });

  it('aria-expanded on the trigger starts out false', async () => {
    await mountVue(basicAccordion());

    expect(getTrigger(0)).toHaveAttribute('aria-expanded', 'false');
  });

  it('aria-expanded on the trigger mirrors the open state', async () => {
    const value = ref<string>();
    await mountVue(() => h(Accordion, { headingLevel: 3, type: 'single', modelValue: value.value }, basicItems));

    value.value = 'item-a';
    await flush();

    expect(getTrigger(0)).toHaveAttribute('aria-expanded', 'true');
  });

  // -------------------------------------------------------------------------
  // Disabled items
  // -------------------------------------------------------------------------

  it('disabled trigger is marked aria-disabled', async () => {
    await mountVue(threeItemAccordion({ isMiddleDisabled: true }));

    expect(getTrigger(1)).toHaveAttribute('aria-disabled', 'true');
  });

  it('a disabled item does not open on click', async () => {
    await mountVue(threeItemAccordion({ isMiddleDisabled: true }));

    await userToggle(getTrigger(1));

    expect(getOpenStates()).toEqual([false, false, false]);
  });

  it("disabled trigger's commandfor points at its own panel", async () => {
    await mountVue(threeItemAccordion({ isMiddleDisabled: true }));

    expect(document.getElementById(getTrigger(1).getAttribute('commandfor') ?? '')).toBe(getPanel(1));
  });

  it('enabled triggers remain in the tab order', async () => {
    await mountVue(threeItemAccordion({ isMiddleDisabled: true }));

    expect([getTrigger(0).tabIndex, getTrigger(2).tabIndex]).toEqual([0, 0]);
  });

  it('Tab reaches the disabled trigger, so keyboard users find the unavailable item', async () => {
    const user = userEvent.setup();
    await mountVue(threeItemAccordion({ isMiddleDisabled: true }));
    getTrigger(0).focus();

    await user.tab();

    expect(document.activeElement).toBe(getTrigger(1));
  });

  // The server HTML gives a disabled item plain `hidden`, but after that the
  // element owns `hidden`: disabling an item does not close it.
  it('keeps an item the user opened open when it becomes disabled', async () => {
    const isDisabled = ref(false);
    await mountVue(() =>
      h(Accordion, { headingLevel: 3 }, () => item('a', 'A', 'Panel A', { disabled: isDisabled.value })),
    );
    await userToggle(getTrigger(0));

    isDisabled.value = true;
    await flush();

    expect(getOpenStates()).toEqual([true]);
  });

  it('keeps the disabled item out of the button when disabled is passed to the trigger anyway', async () => {
    await mountVue(() =>
      h(Accordion, { headingLevel: 3 }, () =>
        h(AccordionItem, { value: 'a' }, () => [
          h(AccordionHeader, null, () => h(AccordionTrigger, { disabled: true as never }, () => 'A')),
          h(AccordionPanel, null, () => 'Panel A'),
        ]),
      ),
    );

    expect(getTrigger(0)).not.toHaveAttribute('disabled');
  });

  it('keeps type="button" when a type is passed to the trigger anyway', async () => {
    await mountVue(() =>
      h(Accordion, { headingLevel: 3 }, () =>
        h(AccordionItem, { value: 'a' }, () => [
          h(AccordionHeader, null, () => h(AccordionTrigger, { type: 'submit' as never }, () => 'A')),
          h(AccordionPanel, null, () => 'Panel A'),
        ]),
      ),
    );

    expect(getTrigger(0)).toHaveAttribute('type', 'button');
  });

  // -------------------------------------------------------------------------
  // Class names
  // -------------------------------------------------------------------------

  it('puts class on the accordion element', async () => {
    await mountVue(() => h(Accordion, { headingLevel: 3, class: 'faq' }, () => item('a', 'A', 'Panel A')));

    expect(document.querySelector('artui-accordion')).toHaveClass('faq');
  });

  it("puts the Item class on the item's heading", async () => {
    await mountVue(styledAccordion());

    expect(document.querySelector('artui-accordion > h3')).toHaveClass('faq-item');
  });

  it("puts the Item class on the item's panel", async () => {
    await mountVue(styledAccordion());

    expect(getPanel(0)).toHaveClass('faq-item');
  });

  it('puts the Header class on the heading', async () => {
    await mountVue(styledAccordion());

    expect(document.querySelector('artui-accordion > h3')).toHaveClass('faq-heading');
  });

  it('puts the Trigger class on the button', async () => {
    await mountVue(styledAccordion());

    expect(getTrigger(0)).toHaveClass('faq-trigger');
  });

  it('puts the Panel class on the panel', async () => {
    await mountVue(styledAccordion());

    expect(getPanel(0)).toHaveClass('faq-panel');
  });

  // The item has no element of its own, so its class travels by provide.
  // A `$stable` slot keeps Vue from re-rendering the panel along with its
  // parent, as a compiled template does, so only the provide can move the class.
  it('moves a changed Item class to the panel', async () => {
    const itemClass = ref('faq-item');
    await mountVue(() =>
      h(Accordion, { headingLevel: 3 }, () =>
        h(AccordionItem, { value: 'a', class: itemClass.value }, () => [
          h(AccordionHeader, null, { default: () => h(AccordionTrigger, null, () => 'A'), $stable: true }),
          h(AccordionPanel, null, { default: () => 'Panel A', $stable: true }),
        ]),
      ),
    );

    itemClass.value = 'faq-item-open';
    await flush();

    expect(getPanel(0)).toHaveClass('faq-item-open');
  });

  // -------------------------------------------------------------------------
  // Misuse reports
  // -------------------------------------------------------------------------

  it('logs an Item with a Panel but no Header', async () => {
    await mountVue(() =>
      h(Accordion, { headingLevel: 3 }, () => h(AccordionItem, { value: 'x' }, () => h(AccordionPanel, null, () => 'Panel only'))),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      "[artui] <artui-accordion> [WCAG 1.3.1]: The panel \"x\" has no heading before it. Put the item's heading, holding its button, right before the panel.",
    );
  });

  it('logs a Header without a Trigger', async () => {
    await mountVue(() =>
      h(Accordion, { headingLevel: 3 }, () =>
        h(AccordionItem, { value: 'x' }, () => [h(AccordionHeader), h(AccordionPanel, null, () => 'Panel')]),
      ),
    );
    const panelId = getPanel(0).id;

    expect(errorSpy).toHaveBeenCalledWith(
      `[artui] <artui-accordion> [WCAG 4.1.2]: The heading of item "x" has no <button>. Put a <button type="button" commandfor="${panelId}" command="--toggle"> holding the title inside the heading.`,
    );
  });

  it('logs an Item without a Panel', async () => {
    await mountVue(() =>
      h(Accordion, { headingLevel: 3 }, () =>
        h(AccordionItem, { value: 'x' }, () =>
          h(AccordionHeader, null, () => h(AccordionTrigger, null, () => 'Trigger only')),
        ),
      ),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-accordion> [WCAG 1.3.1]: Item 1 has no panel. Put the panel element, such as a <div>, right after its heading.',
    );
  });

  it('logs duplicate-values when two Items share the same value', async () => {
    await mountVue(() => h(Accordion, { headingLevel: 3 }, () => [item('dup', 'First', 'Panel 1'), item('dup', 'Second', 'Panel 2')]));

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-accordion>: data-value="dup" is used by more than one panel. Give each panel a unique data-value.',
    );
  });

  it('logs empty when Accordion renders with no Items', async () => {
    await mountVue(() => h(Accordion, { headingLevel: 3 }));

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-accordion>: It has no items. Add a heading with a <button> inside for each item, followed by its panel.',
    );
  });

  // vue-tsc cannot type slot content, so an empty name compiles in Vue.
  it('reports a placeholder trigger name that only shows up at runtime', async () => {
    await mountVue(() => h(Accordion, { headingLevel: 3 }, () => item('x', '', 'Panel')));

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-accordion> [WCAG 4.1.2]: The button of item "x" has no accessible name. Add text, aria-label or aria-labelledby.',
    );
  });

  // vue-tsc cannot see the slot next to aria-label, so the element reports it.
  it('reports a trigger named by both its text and aria-label', async () => {
    await mountVue(() =>
      h(Accordion, { headingLevel: 3 }, () =>
        h(AccordionItem, { value: 'x' }, () => [
          h(AccordionHeader, null, () => h(AccordionTrigger, { 'aria-label': 'Shipping' }, () => 'Shipping')),
          h(AccordionPanel, null, () => 'Panel'),
        ]),
      ),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-accordion> [WCAG 2.5.3]: The button of item "x" has both text and aria-label. Keep one: aria-label replaces the visible text for screen readers.',
    );
  });

  // -------------------------------------------------------------------------
  // Controlled and uncontrolled value
  // -------------------------------------------------------------------------

  it('controlled single value prop opens the matching item', async () => {
    await mountVue(() => h(Accordion, { headingLevel: 3, type: 'single', modelValue: 'item-a' }, basicItems));

    expect(getOpenStates()).toEqual([true, false]);
  });

  it('controlled single value prop moves the open item when it changes', async () => {
    const value = ref('item-a');
    await mountVue(() => h(Accordion, { headingLevel: 3, type: 'single', modelValue: value.value }, basicItems));

    value.value = 'item-b';
    await flush();

    expect(getOpenStates()).toEqual([false, true]);
  });

  it('controlled value hides the item it closes with hidden=until-found', async () => {
    const value = ref('item-a');
    await mountVue(() => h(Accordion, { headingLevel: 3, type: 'single', modelValue: value.value }, basicItems));

    value.value = 'item-b';
    await flush();

    expect(getPanel(0)).toHaveAttribute('hidden', 'until-found');
  });

  it('controlled multiple value array opens the correct items', async () => {
    const value = ref<string[]>([]);
    await mountVue(() => h(Accordion, { headingLevel: 3, type: 'multiple', modelValue: value.value }, basicItems));

    value.value = ['item-a', 'item-b'];
    await flush();

    expect(getOpenStates()).toEqual([true, true]);
  });

  it('emits update:modelValue with the toggled value on user interaction', async () => {
    const handleUpdate = vi.fn();
    await mountVue(basicAccordion({ 'onUpdate:modelValue': handleUpdate }));

    await userToggle(getTrigger(0));

    expect(handleUpdate).toHaveBeenCalledWith('item-a');
  });

  it('single-mode update:modelValue reports opening an item, not closing it', async () => {
    const handleUpdate = vi.fn();
    await mountVue(basicAccordion({ 'onUpdate:modelValue': handleUpdate }));

    await userToggle(getTrigger(0));
    await userToggle(getTrigger(0));

    expect(handleUpdate.mock.calls).toEqual([['item-a']]);
  });

  it('multiple-mode update:modelValue receives every open value', async () => {
    const handleUpdate = vi.fn();
    await mountVue(multipleAccordion({ 'onUpdate:modelValue': handleUpdate }));

    await userToggle(getTrigger(0));
    await userToggle(getTrigger(1));

    expect(handleUpdate).toHaveBeenLastCalledWith(['item-a', 'item-b']);
  });

  it('emits update:modelValue when find-in-page reveals an item', async () => {
    const handleUpdate = vi.fn();
    await mountVue(basicAccordion({ 'onUpdate:modelValue': handleUpdate }));

    await revealByFindInPage(getPanel(1));

    expect(handleUpdate).toHaveBeenCalledWith('item-b');
  });

  it('update:modelValue ignores a nested accordion', async () => {
    const handleUpdate = vi.fn();
    await mountVue(() =>
      h(Accordion, { headingLevel: 3, defaultValue: 'outer', 'onUpdate:modelValue': handleUpdate }, () =>
        h(AccordionItem, { value: 'outer' }, () => [
          h(AccordionHeader, null, () => h(AccordionTrigger, null, () => 'Outer')),
          h(AccordionPanel, null, () => h(Accordion, { headingLevel: 4 }, basicItems)),
        ]),
      ),
    );
    const innerTrigger = document.querySelector<HTMLElement>('h4 > button') as HTMLElement;

    await userToggle(innerTrigger);

    expect(handleUpdate).not.toHaveBeenCalled();
  });

  it('controlled value keeps an item the user opened while the page has not answered', async () => {
    await mountVue(() => h(Accordion, { headingLevel: 3, type: 'single', modelValue: 'item-a' }, basicItems));

    await userToggle(getTrigger(1));

    expect(getOpenStates()).toEqual([false, true]);
  });

  it('v-model follows the item the user opens', async () => {
    const Controlled = defineComponent(() => {
      const value = ref('item-a');
      return () =>
        h(
          Accordion<'single'>,
          { headingLevel: 3, modelValue: value.value, 'onUpdate:modelValue': (next: string) => (value.value = next) },
          basicItems,
        );
    });
    await mountVue(Controlled);

    await userToggle(getTrigger(1));

    expect(document.querySelector('artui-accordion')).toHaveAttribute('value', 'item-b');
  });

  // A `value` attribute would open items behind the bound value's back.
  it('drops a value attribute instead of passing it to the host', async () => {
    await mountVue(() => h(Accordion, { headingLevel: 3, value: 'item-a' } as never, basicItems));

    expect(document.querySelector('artui-accordion')).not.toHaveAttribute('value');
  });

  // -------------------------------------------------------------------------
  // Server rendering and hydration
  // -------------------------------------------------------------------------

  describe('server rendering', () => {
    const hydratedApps: App[] = [];

    afterEach(() => {
      for (const app of hydratedApps.splice(0)) app.unmount();
    });

    it('renders the server HTML that the SSR build renders', async () => {
      const html = await renderVueToString(serverPage());

      expect(html).toBe(SERVER_HTML);
    });

    it('renders the heading, button and panel markup into the server HTML', async () => {
      const html = parseServerHtml(await renderVueToString(basicAccordion({ defaultValue: 'item-a' })));

      expect(
        html.querySelector('artui-accordion > h3 > button[type="button"][command="--toggle"][aria-expanded="true"]')
          ?.textContent,
      ).toBe('Section A');
    });

    it("marks a closed item's trigger aria-expanded=false in the server HTML", async () => {
      const html = parseServerHtml(await renderVueToString(basicAccordion({ defaultValue: 'item-a' })));

      expect(html.querySelectorAll('button')[1]?.getAttribute('aria-expanded')).toBe('false');
    });

    it('hides a closed panel in the server HTML', async () => {
      const html = parseServerHtml(await renderVueToString(basicAccordion({ defaultValue: 'item-a' })));

      expect(getOpenStates(html)).toEqual([true, false]);
    });

    // React can only render plain `hidden`; Vue renders the value the element
    // sets, so find-in-page reaches closed text before the element runs.
    it('hides a closed panel with hidden=until-found in the server HTML', async () => {
      const html = parseServerHtml(await renderVueToString(basicAccordion()));

      expect(html.querySelector('[data-value]')?.getAttribute('hidden')).toBe('until-found');
    });

    it('leaves hidden off an open panel in the server HTML', async () => {
      const html = parseServerHtml(await renderVueToString(basicAccordion({ defaultValue: 'item-a' })));

      expect(html.querySelector('[data-value="item-a"]')?.hasAttribute('hidden')).toBe(false);
    });

    it('hides a closed disabled panel with plain hidden in the server HTML', async () => {
      const html = parseServerHtml(await renderVueToString(threeItemAccordion({ isMiddleDisabled: true })));

      expect(html.querySelectorAll('[data-value]')[1]?.getAttribute('hidden')).toBe('');
    });

    it('keeps hidden=until-found on a closed panel once the element upgrades the server HTML', async () => {
      const container = await renderServerHtml(basicAccordion());

      expect(container.querySelector('[data-value]')).toHaveAttribute('hidden', 'until-found');
    });

    it('keeps every item open that defaultValue lists when the element upgrades', async () => {
      const container = await renderServerHtml(multipleAccordion({ defaultValue: ['item-a', 'item-b'] }));

      expect(getOpenStates(container)).toEqual([true, true]);
    });

    it('keeps a single item open that defaultValue lists when the element upgrades', async () => {
      const container = await renderServerHtml(() =>
        h(Accordion, { headingLevel: 3, defaultValue: 'only' }, () => item('only', 'Only', 'Panel')),
      );

      expect(getOpenStates(container)).toEqual([true]);
    });

    it('renders class as the class of the accordion element', async () => {
      const html = await renderVueToString(() => h(Accordion, { headingLevel: 3, class: 'faq' }, () => item('a', 'A', 'Panel A')));

      expect(html).toMatch(/^<artui-accordion [^>]*class="faq"/);
    });

    it('hydrates closed items and a disabled item without a mismatch', async () => {
      const { warnings } = await hydrateVue(threeItemAccordion({ isMiddleDisabled: true }));

      expect(warnings).toEqual([]);
    });

    it('hydrates without a console error', async () => {
      await hydrateVue(threeItemAccordion({ isMiddleDisabled: true }));

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('hydrates an accordion with an open item without a mismatch', async () => {
      const { warnings } = await hydrateVue(multipleAccordion({ defaultValue: ['item-b'] }));

      expect(warnings).toEqual([]);
    });

    it('hydrates an accordion with an item class without a mismatch', async () => {
      const { warnings } = await hydrateVue(serverPage());

      expect(warnings).toEqual([]);
    });

    it('hydrates a controlled accordion without a mismatch', async () => {
      const { warnings } = await hydrateVue(() =>
        h(Accordion, { headingLevel: 3, type: 'multiple', modelValue: ['item-a'] }, basicItems),
      );

      expect(warnings).toEqual([]);
    });

    // In a production bundle Vue often hydrates in the same task as the
    // element's define, before the element's first update.
    it('hydrates without a mismatch when Vue runs before the element', async () => {
      const page = serverPage();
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

    it('keeps the server-rendered nodes through hydration', async () => {
      const page = threeItemAccordion({ isMiddleDisabled: true });
      const container = await renderServerHtml(page);
      const serverPanel = container.querySelector('[data-value]');
      const app = createSSRApp(page);
      hydratedApps.push(app);

      app.mount(container);
      await flush();

      expect(container.querySelector('[data-value]')).toBe(serverPanel);
    });

    it('emits update:modelValue after hydration when a trigger is clicked', async () => {
      const handleUpdate = vi.fn();
      await hydrateVue(basicAccordion({ 'onUpdate:modelValue': handleUpdate }));

      await userToggle(getTrigger(1));

      expect(handleUpdate).toHaveBeenCalledWith('item-b');
    });
  });
});
