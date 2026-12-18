import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toOpenValues } from '../../components/accordion/accordion-element';
import { flush, mount } from '../helpers';
import { installPlatformShims } from '../platform-shims';

import type { AccordionChangeDetail } from '../../components/accordion/accordion-element';

const ERROR = 'data-artui-error';
const TAG = 'artui-accordion';

function item(value: string, buttonAttributes = '', panelAttributes = ''): string {
  return (
    `<h3><button type="button" commandfor="${value}-panel" command="--toggle"${buttonAttributes}>Title ${value}</button></h3>` +
    `<div id="${value}-panel" data-value="${value}"${panelAttributes}>Panel ${value}</div>`
  );
}

function accordion(items: string, attributes = ''): string {
  return `<artui-accordion ${attributes}>${items}</artui-accordion>`;
}

const THREE_ITEMS = accordion(item('a') + item('b') + item('c'));
const OPEN = ' aria-expanded="true"';
const DISABLED = ' aria-disabled="true"';

function getTriggers(host: HTMLElement): HTMLButtonElement[] {
  return Array.from(host.querySelectorAll<HTMLButtonElement>(':scope > h3 > button'));
}

function getTrigger(host: HTMLElement, index: number): HTMLButtonElement {
  return getTriggers(host)[index] as HTMLButtonElement;
}

function getPanel(host: HTMLElement, index: number): HTMLElement {
  return host.querySelectorAll<HTMLElement>(':scope > [data-value]')[index] as HTMLElement;
}

function getOpenStates(host: HTMLElement): boolean[] {
  return Array.from(host.querySelectorAll(':scope > [data-value]'), (panel) => !panel.hasAttribute('hidden'));
}

async function click(element: HTMLElement): Promise<void> {
  element.click();
  await flush();
}

async function pressKey(element: HTMLElement, key: string): Promise<void> {
  const user = userEvent.setup();
  element.focus();
  await user.keyboard(key);
  await flush();
}

function press(element: HTMLElement, key: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  element.focus();
  element.dispatchEvent(event);
  return event;
}

// What the browser does when find-in-page or a fragment matches text in a
// hidden="until-found" element: beforematch first, then it removes hidden.
async function revealByFindInPage(panel: HTMLElement): Promise<void> {
  panel.dispatchEvent(new Event('beforematch', { bubbles: true }));
  panel.removeAttribute('hidden');
  await flush();
}

function recordChanges(target: EventTarget): AccordionChangeDetail[] {
  const details: AccordionChangeDetail[] = [];
  target.addEventListener('artui-change', (event) => {
    details.push((event as CustomEvent<AccordionChangeDetail>).detail);
  });
  return details;
}

describe('<artui-accordion>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('initial state', () => {
    it('closes every item that no trigger marks open', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      expect(getOpenStates(host)).toEqual([false, false, false]);
    });

    it('keeps an item open whose trigger has aria-expanded="true"', async () => {
      const host = await mount(accordion(item('a') + item('b', OPEN)), TAG);

      expect(getOpenStates(host)).toEqual([false, true]);
    });

    it('closes a panel written without hidden, which was readable before the script ran', async () => {
      const host = await mount(accordion(item('a')), TAG);

      expect(getPanel(host, 0)).toHaveAttribute('hidden');
    });

    it('hides a closed panel with hidden="until-found", so find-in-page still reaches it', async () => {
      const host = await mount(accordion(item('a')), TAG);

      expect(getPanel(host, 0)).toHaveAttribute('hidden', 'until-found');
    });

    it('turns a plain hidden on a closed panel into hidden="until-found"', async () => {
      const host = await mount(accordion(item('a', '', ' hidden')), TAG);

      expect(getPanel(host, 0)).toHaveAttribute('hidden', 'until-found');
    });

    it('opens a panel written with hidden when its trigger is marked open', async () => {
      const host = await mount(accordion(item('a', OPEN, ' hidden="until-found"')), TAG);

      expect(getOpenStates(host)).toEqual([true]);
    });

    it('hides the closed panel of a disabled item with plain hidden, out of find-in-page', async () => {
      const host = await mount(accordion(item('a', DISABLED)), TAG);

      expect(getPanel(host, 0)).toHaveAttribute('hidden', '');
    });

    it('marks the trigger of a closed item as collapsed', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      expect(getTrigger(host, 0)).toHaveAttribute('aria-expanded', 'false');
    });

    it('lets value decide over the triggers marked open', async () => {
      const host = await mount(accordion(item('a', OPEN) + item('b'), 'value="b"'), TAG);

      expect(getOpenStates(host)).toEqual([false, true]);
    });

    it('leaves a panel open that script opens after the upgrade', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      getPanel(host, 1).removeAttribute('hidden');
      await flush();

      expect(getOpenStates(host)).toEqual([false, true, false]);
    });

    it('reads the marker of an item that arrives after the host', async () => {
      const host = await mount(accordion(''), TAG);

      host.innerHTML = item('a', OPEN);
      await flush();

      expect(getOpenStates(host)).toEqual([true]);
    });

    it('adds no light-DOM children of its own', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      expect(host.children).toHaveLength(6);
    });
  });

  describe('toggling', () => {
    it('opens an item on click', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      await click(getTrigger(host, 0));

      expect(getOpenStates(host)).toEqual([true, false, false]);
    });

    it('marks an item the user opens as expanded', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      await click(getTrigger(host, 0));

      expect(getTrigger(host, 0)).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes an open item on click', async () => {
      const host = await mount(accordion(item('a', OPEN)), TAG);

      await click(getTrigger(host, 0));

      expect(getOpenStates(host)).toEqual([false]);
    });

    it('hides an item the user closes with hidden="until-found"', async () => {
      const host = await mount(accordion(item('a', OPEN)), TAG);

      await click(getTrigger(host, 0));

      expect(getPanel(host, 0)).toHaveAttribute('hidden', 'until-found');
    });

    it('opens an item with Enter', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      await pressKey(getTrigger(host, 0), '{Enter}');

      expect(getOpenStates(host)).toEqual([true, false, false]);
    });

    it('opens an item with Space', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      await pressKey(getTrigger(host, 0), ' ');

      expect(getOpenStates(host)).toEqual([true, false, false]);
    });

    it('keeps focus on the trigger the user activated', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      await pressKey(getTrigger(host, 0), '{Enter}');

      expect(document.activeElement).toBe(getTrigger(host, 0));
    });

    it('ignores a command other than --toggle', async () => {
      const host = await mount(accordion(item('a').replace('command="--toggle"', 'command="--other"')), TAG);

      await click(getTrigger(host, 0));

      expect(getOpenStates(host)).toEqual([false]);
    });

    it('leaves the outer accordion alone when a nested item toggles', async () => {
      const host = await mount(
        accordion(
          `<h3><button type="button" commandfor="outer-panel" command="--toggle"${OPEN}>Outer</button></h3>` +
            `<div id="outer-panel" data-value="outer">${accordion(item('inner'))}</div>`,
        ),
        TAG,
      );
      const changes = recordChanges(host);
      const inner = host.querySelector<HTMLElement>(`${TAG} ${TAG}`) as HTMLElement;

      await click(getTrigger(inner, 0));

      expect(changes.map((change) => change.value)).toEqual([['inner']]);
    });
  });

  describe('disabled items', () => {
    const WITH_DISABLED = accordion(item('a') + item('b', DISABLED) + item('c'));

    it('does not open a disabled item on click', async () => {
      const host = await mount(WITH_DISABLED, TAG);

      await click(getTrigger(host, 1));

      expect(getOpenStates(host)).toEqual([false, false, false]);
    });

    it('does not close a disabled item that starts open', async () => {
      const host = await mount(accordion(item('a', `${OPEN}${DISABLED}`)), TAG);

      await click(getTrigger(host, 0));

      expect(getOpenStates(host)).toEqual([true]);
    });

    it('keeps a disabled trigger in the tab order', async () => {
      const host = await mount(WITH_DISABLED, TAG);

      expect(getTrigger(host, 1).tabIndex).toBe(0);
    });

    it('toggles an item again once its button loses aria-disabled', async () => {
      const host = await mount(WITH_DISABLED, TAG);

      getTrigger(host, 1).removeAttribute('aria-disabled');
      await flush();
      await click(getTrigger(host, 1));

      expect(getOpenStates(host)).toEqual([false, true, false]);
    });

    it('makes a closed panel findable again once its button loses aria-disabled', async () => {
      const host = await mount(WITH_DISABLED, TAG);

      getTrigger(host, 1).removeAttribute('aria-disabled');
      await flush();

      expect(getPanel(host, 1)).toHaveAttribute('hidden', 'until-found');
    });

    it('does not dispatch artui-change for a disabled item', async () => {
      const host = await mount(WITH_DISABLED, TAG);
      const changes = recordChanges(host);

      await click(getTrigger(host, 1));

      expect(changes).toEqual([]);
    });
  });

  describe('single mode', () => {
    it('closes the open item when the user opens another', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      await click(getTrigger(host, 0));
      await click(getTrigger(host, 1));

      expect(getOpenStates(host)).toEqual([false, true, false]);
    });

    it('keeps the first item open when the markup marks two', async () => {
      const host = await mount(accordion(item('a', OPEN) + item('b', OPEN)), TAG);

      expect(getOpenStates(host)).toEqual([true, false]);
    });

    it('keeps the item script opens and closes the other', async () => {
      const host = await mount(accordion(item('a', OPEN) + item('b')), TAG);

      getPanel(host, 1).removeAttribute('hidden');
      await flush();

      expect(getOpenStates(host)).toEqual([false, true]);
    });
  });

  describe('multiple mode', () => {
    it('keeps the first item open when the user opens a second', async () => {
      const host = await mount(accordion(item('a') + item('b'), 'type="multiple"'), TAG);

      await click(getTrigger(host, 0));
      await click(getTrigger(host, 1));

      expect(getOpenStates(host)).toEqual([true, true]);
    });

    it('keeps every item open that the markup marks open', async () => {
      const host = await mount(accordion(item('a', OPEN) + item('b', OPEN), 'type="multiple"'), TAG);

      expect(getOpenStates(host)).toEqual([true, true]);
    });
  });

  describe('the value attribute', () => {
    it('opens the items it lists', async () => {
      const host = await mount(accordion(item('a') + item('b') + item('c'), 'type="multiple" value="a c"'), TAG);

      expect(getOpenStates(host)).toEqual([true, false, true]);
    });

    it('moves the open item when it changes', async () => {
      const host = await mount(accordion(item('a') + item('b'), 'value="a"'), TAG);

      host.setAttribute('value', 'b');
      await flush();

      expect(getOpenStates(host)).toEqual([false, true]);
    });

    it('updates aria-expanded when it changes', async () => {
      const host = await mount(accordion(item('a') + item('b'), 'value="a"'), TAG);

      host.setAttribute('value', 'b');
      await flush();

      expect(getTrigger(host, 1)).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes every item when it is empty', async () => {
      const host = await mount(accordion(item('a', OPEN) + item('b'), 'value=""'), TAG);

      expect(getOpenStates(host)).toEqual([false, false]);
    });

    it('does not undo a click the page has not answered with a new value', async () => {
      const host = await mount(accordion(item('a') + item('b'), 'value="a"'), TAG);

      await click(getTrigger(host, 1));

      expect(getOpenStates(host)).toEqual([false, true]);
    });
  });

  describe('find in page', () => {
    it('opens the item whose panel the browser reveals', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      await revealByFindInPage(getPanel(host, 1));

      expect(getOpenStates(host)).toEqual([false, true, false]);
    });

    it('marks the revealed item as expanded', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      await revealByFindInPage(getPanel(host, 1));

      expect(getTrigger(host, 1)).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes the open item in single mode', async () => {
      const host = await mount(accordion(item('a', OPEN) + item('b')), TAG);

      await revealByFindInPage(getPanel(host, 1));

      expect(getOpenStates(host)).toEqual([false, true]);
    });

    it('keeps the open item in multiple mode', async () => {
      const host = await mount(accordion(item('a', OPEN) + item('b'), 'type="multiple"'), TAG);

      await revealByFindInPage(getPanel(host, 1));

      expect(getOpenStates(host)).toEqual([true, true]);
    });

    it('dispatches artui-change with the open values', async () => {
      const host = await mount(THREE_ITEMS, TAG);
      const changes = recordChanges(host);

      await revealByFindInPage(getPanel(host, 2));

      expect(changes).toEqual([{ value: ['c'] }]);
    });
  });

  describe('events', () => {
    it('dispatches a bubbling artui-change with the open values when the user opens an item', async () => {
      const host = await mount(THREE_ITEMS, TAG);
      const changes = recordChanges(document.body);

      await click(getTrigger(host, 1));

      expect(changes).toEqual([{ value: ['b'] }]);
    });

    it('dispatches artui-change when the user closes an item', async () => {
      const host = await mount(accordion(item('a', OPEN) + item('b')), TAG);
      const changes = recordChanges(host);

      await click(getTrigger(host, 0));

      expect(changes).toEqual([{ value: [] }]);
    });

    it('reports every open item in multiple mode', async () => {
      const host = await mount(accordion(item('a', OPEN) + item('b'), 'type="multiple"'), TAG);
      const changes = recordChanges(host);

      await click(getTrigger(host, 1));

      expect(changes).toEqual([{ value: ['a', 'b'] }]);
    });

    it('does not dispatch artui-change when value opens an item', async () => {
      const host = await mount(accordion(item('a') + item('b'), 'value="a"'), TAG);
      const changes = recordChanges(host);

      host.setAttribute('value', 'b');
      await flush();

      expect(changes).toEqual([]);
    });

    it('does not dispatch artui-change when script opens an item', async () => {
      const host = await mount(THREE_ITEMS, TAG);
      const changes = recordChanges(host);

      getPanel(host, 0).removeAttribute('hidden');
      await flush();

      expect(changes).toEqual([]);
    });
  });

  describe('semantics', () => {
    it('does not make a panel a region', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      expect(getPanel(host, 0)).not.toHaveAttribute('role');
    });

    it('leaves a panel unlabelled', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      expect(getPanel(host, 0)).not.toHaveAttribute('aria-labelledby');
    });

    it('lets a link or script focus a panel without adding it to the tab order', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      expect(getPanel(host, 0)).toHaveAttribute('tabindex', '-1');
    });

    it('keeps the trigger inside its heading', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      expect(getTrigger(host, 0).parentElement?.localName).toBe('h3');
    });
  });

  describe('keyboard', () => {
    it('leaves ArrowDown on a trigger to the browser, which scrolls with it', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      const event = press(getTrigger(host, 0), 'ArrowDown');

      expect(event.defaultPrevented).toBe(false);
    });

    it('keeps focus on the trigger on ArrowDown', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      press(getTrigger(host, 0), 'ArrowDown');

      expect(document.activeElement).toBe(getTrigger(host, 0));
    });

    it('leaves End on a trigger to the browser', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      const event = press(getTrigger(host, 0), 'End');

      expect(event.defaultPrevented).toBe(false);
    });

    it('does not open an item on ArrowDown', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      press(getTrigger(host, 0), 'ArrowDown');
      await flush();

      expect(getOpenStates(host)).toEqual([false, false, false]);
    });
  });

  describe('misuse in development', () => {
    it('accepts a complete accordion', async () => {
      const host = await mount(THREE_ITEMS, TAG);

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a trigger named by aria-label', async () => {
      const host = await mount(
        accordion(
          '<h3><button type="button" commandfor="a-panel" command="--toggle" aria-label="Shipping"></button></h3>' +
            '<div id="a-panel" data-value="a">Panel</div>',
        ),
        TAG,
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts items of any heading level', async () => {
      const host = await mount(accordion(item('a').replaceAll('h3', 'h5')), TAG);

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('ignores a heading-level attribute left over from earlier markup', async () => {
      const host = await mount(accordion(item('a'), 'heading-level="2"'), TAG);

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports item headings of different levels', async () => {
      const host = await mount(accordion(item('a') + item('b').replaceAll('h3', 'h4')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'Item headings mix <h3> and <h4>. Give every item heading in one accordion the same level.',
      );
    });

    it('reports an unknown type', async () => {
      const host = await mount(accordion(item('a'), 'type="many"'), TAG);

      expect(host).toHaveAttribute(ERROR, 'type="many" is not supported. Use type="single" or type="multiple".');
    });

    it('reports <details> items left over from earlier markup', async () => {
      const host = await mount(
        accordion('<details data-value="a"><summary><h3>Title</h3></summary><div>Panel</div></details>'),
        TAG,
      );

      expect(host).toHaveAttribute(
        ERROR,
        '<details> items are no longer supported, because screen readers drop a heading inside <summary>. Write each item as a heading holding a <button type="button" commandfor="panel-id" command="--toggle">, followed by the panel <div id="panel-id" data-value="…">.',
      );
    });

    it('reports an accordion without items', async () => {
      const host = await mount(accordion(''), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'It has no items. Add a heading with a <button> inside for each item, followed by its panel.',
      );
    });

    it('reports a trigger that is not inside a heading', async () => {
      const host = await mount(
        accordion(
          '<button type="button" commandfor="a-panel" command="--toggle">Title</button><div id="a-panel" data-value="a">Panel</div>',
        ),
        TAG,
      );

      expect(host).toHaveAttribute(
        ERROR,
        'A <button> sits directly inside <artui-accordion>. Put each item\'s button inside a heading, such as an <h3>, with the panel right after the heading.',
      );
    });

    it('reports a panel without a heading before it', async () => {
      const host = await mount(accordion('<div id="a-panel" data-value="a">Panel</div>'), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The panel "a" has no heading before it. Put the item\'s heading, holding its button, right before the panel.',
      );
    });

    it('reports an element that belongs to no item', async () => {
      const host = await mount(accordion(`${item('a')}<p>More text</p>`), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        '<p> is not part of an item. Each item is a heading followed by one panel element: move this content into a panel.',
      );
    });

    it('reports a heading without a button', async () => {
      const host = await mount(accordion('<h3>Title</h3><div id="a-panel" data-value="a">Panel</div>'), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The heading of item "a" has no <button>. Put a <button type="button" commandfor="a-panel" command="--toggle"> holding the title inside the heading.',
      );
    });

    it('reports a trigger without type="button"', async () => {
      const host = await mount(accordion(item('a').replace('type="button" ', '')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The button of item "a" has no type="button". Add it, so the button cannot submit a form.',
      );
    });

    it('reports a trigger without text', async () => {
      const host = await mount(accordion(item('a').replace('Title a', ' ')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The button of item "a" has no accessible name. Add text, aria-label or aria-labelledby.',
      );
    });

    it('reports a trigger that only says a placeholder', async () => {
      const host = await mount(accordion(item('a').replace('Title a', 'Image')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The button of item "a" is named "Image" by its text, which says nothing. Write a name that says what it is for.',
      );
    });

    it('reports a trigger with both text and aria-label', async () => {
      const host = await mount(accordion(item('a', ' aria-label="Delivery"')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The button of item "a" has both text and aria-label. Keep one: aria-label replaces the visible text for screen readers.',
      );
    });

    it('reports a trigger labelled by an id that does not exist', async () => {
      const host = await mount(
        accordion(
          '<h3><button type="button" commandfor="a-panel" command="--toggle" aria-labelledby="missing"></button></h3>' +
            '<div id="a-panel" data-value="a">Panel</div>',
        ),
        TAG,
      );

      expect(host).toHaveAttribute(
        ERROR,
        'The button of item "a" has aria-labelledby="missing", but no element has that id. Use the id of the element that holds its name.',
      );
    });

    it('reports a heading without a panel after it', async () => {
      const host = await mount(accordion('<h3><button type="button" command="--toggle">Title</button></h3>'), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'Item 1 has no panel. Put the panel element, such as a <div>, right after its heading.',
      );
    });

    it('reports a panel without an id', async () => {
      const host = await mount(accordion(item('a').replace('id="a-panel" ', '')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The panel of item "a" has no id. Give it one and set the button\'s commandfor to it.',
      );
    });

    it('reports a trigger without commandfor', async () => {
      const host = await mount(accordion(item('a').replace('commandfor="a-panel" ', '')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The button of item "a" has no commandfor. Set it to "a-panel", the id of the panel right after its heading.',
      );
    });

    it('reports a trigger whose commandfor names another element', async () => {
      const host = await mount(accordion(item('a').replace('commandfor="a-panel"', 'commandfor="b-panel"')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The button of item "a" has commandfor="b-panel". Set it to "a-panel", the id of the panel right after its heading.',
      );
    });

    it('reports a trigger without command="--toggle"', async () => {
      const host = await mount(accordion(item('a').replace('command="--toggle"', 'command="toggle"')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The button of item "a" has command="toggle". Set command="--toggle", so it opens and closes its panel.',
      );
    });

    it('reports a panel without a data-value', async () => {
      const host = await mount(accordion(item('a').replace(' data-value="a"', '')), TAG);

      expect(host).toHaveAttribute(ERROR, 'Item 1 has no data-value on its panel. Give each panel a unique data-value.');
    });

    it('reports a data-value with whitespace', async () => {
      const host = await mount(accordion(item('a').replace('data-value="a"', 'data-value="a b"')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'data-value="a b" contains whitespace, so value cannot list it. Use a data-value without spaces.',
      );
    });

    it('reports two panels with the same data-value', async () => {
      const host = await mount(
        accordion(item('one').replace('data-value="one"', 'data-value="dup"') + item('two').replace('data-value="two"', 'data-value="dup"')),
        TAG,
      );

      expect(host).toHaveAttribute(
        ERROR,
        'data-value="dup" is used by more than one panel. Give each panel a unique data-value.',
      );
    });

    it('reports a value that names no item', async () => {
      const host = await mount(accordion(item('a'), 'value="z"'), TAG);

      expect(host).toHaveAttribute(ERROR, 'value lists "z", but no panel has data-value="z". List the data-value of a panel.');
    });

    it('reports a single-mode value that lists two items', async () => {
      const host = await mount(accordion(item('a') + item('b'), 'value="a b"'), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'type="single" opens one item, but value lists 2. Set value to one data-value, or use type="multiple".',
      );
    });

    it('reports single-mode markup that marks two items open', async () => {
      const host = await mount(accordion(item('a', OPEN) + item('b', OPEN)), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'type="single" opens one item, but 2 buttons have aria-expanded="true". Mark one item open, or use type="multiple".',
      );
    });

    it('logs the WCAG criterion', async () => {
      await mount(accordion(item('a') + item('b').replaceAll('h3', 'h4')), TAG);

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-accordion> [WCAG 1.3.1]: Item headings mix <h3> and <h4>. Give every item heading in one accordion the same level.',
      );
    });

    it('clears the report once the markup is fixed', async () => {
      const host = await mount(accordion(item('a'), 'type="many"'), TAG);

      host.setAttribute('type', 'multiple');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('checks items that arrive after the host', async () => {
      const host = await mount(accordion(''), TAG);

      host.innerHTML = item('a');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('registration', () => {
    it('can be loaded a second time without throwing', async () => {
      vi.resetModules();

      await expect(import('../../components/accordion/accordion-element')).resolves.toBeDefined();
    });
  });
});

describe('toOpenValues', () => {
  it('lists one value', () => {
    const values = toOpenValues('shipping');

    expect(values).toEqual(['shipping']);
  });

  it('opens nothing for an empty value', () => {
    const values = toOpenValues('');

    expect(values).toEqual([]);
  });

  it('opens nothing when no value is given', () => {
    const values = toOpenValues(undefined);

    expect(values).toEqual([]);
  });

  it('keeps a list of values', () => {
    const values = toOpenValues(['shipping', 'returns']);

    expect(values).toEqual(['shipping', 'returns']);
  });
});
