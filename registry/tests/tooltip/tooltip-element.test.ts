import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/tooltip/tooltip-element';
import { flush, mount } from '../helpers';
import { POPOVER_OPEN, installPlatformShims } from '../platform-shims';

const ERROR = 'data-artui-error';
const ICON = '<svg aria-hidden="true" viewBox="0 0 20 20"></svg>';
const OPEN_DELAY = 300;
const CLOSE_DELAY = 200;

interface PageParts {
  kind?: string;
  trigger?: string;
  tooltip?: string;
}

const LABEL_TRIGGER = `<button type="button" id="trigger">${ICON}</button>`;
const LABEL_TOOLTIP = '<span id="tip" role="tooltip" popover="manual">Bold</span>';

function page({ kind = 'label', trigger = LABEL_TRIGGER, tooltip = LABEL_TOOLTIP }: PageParts = {}): string {
  return `
    <button type="button" id="before">Before</button>
    <artui-tooltip kind="${kind}">${trigger}${tooltip}</artui-tooltip>
    <button type="button" id="after">After</button>`;
}

function describedPage(parts: PageParts = {}): string {
  return page({
    kind: 'description',
    trigger: '<button type="button" id="trigger">Save</button>',
    tooltip: '<span id="tip" role="tooltip" popover="manual">Saves a draft</span>',
    ...parts,
  });
}

function getTrigger(): HTMLElement {
  return document.getElementById('trigger') as HTMLElement;
}

function getTooltip(): HTMLElement {
  return document.querySelector('[role="tooltip"]') as HTMLElement;
}

function isOpen(tooltip = getTooltip()): boolean {
  return tooltip.hasAttribute(POPOVER_OPEN);
}

function pointer(type: string, target: Element, options: PointerEventInit = {}): void {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'mouse', ...options }));
}

/** The pointer moves from outside onto `target`. */
function hover(target: Element, pointerType = 'mouse'): void {
  pointer('pointerover', target, { pointerType, relatedTarget: document.body });
}

/** The pointer moves from `from` to `to`, which may be outside the tooltip. */
function moveOut(from: Element, to: Element = document.body): void {
  pointer('pointerout', from, { relatedTarget: to });
}

function pressEscape(target: Element = document.body): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

// jsdom guesses :focus-visible from the events it saw last, across tests, and
// guesses wrong for some Tab presses. A browser matches it for keyboard focus
// and not for focus that follows a mouse action; the tests say which they mean.
const matches = Element.prototype.matches;

function setFocusVisible(isVisible: boolean): void {
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string): boolean {
    if (selector === ':focus-visible') return isVisible && this === document.activeElement;
    return matches.call(this, selector);
  });
}

async function tabToTrigger(): Promise<void> {
  (document.getElementById('before') as HTMLElement).focus();
  await userEvent.tab();
}

describe('<artui-tooltip>', () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setFocusVisible(true);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  describe('wiring', () => {
    it('names the trigger after the tooltip with kind="label"', async () => {
      await mount(page(), 'artui-tooltip');

      expect(getTrigger()).toHaveAccessibleName('Bold');
    });

    it('describes the trigger with the tooltip with kind="description"', async () => {
      await mount(describedPage(), 'artui-tooltip');

      expect(getTrigger()).toHaveAccessibleDescription('Saves a draft');
    });

    it('keeps an aria-describedby the trigger already has', async () => {
      await mount(
        describedPage({ trigger: '<button type="button" id="trigger" aria-describedby="hint">Save</button><p id="hint">Ctrl+S</p>' }),
        'artui-tooltip',
      );

      expect(getTrigger()).toHaveAttribute('aria-describedby', 'hint tip');
    });

    it('gives the tooltip popover="manual" when it has no popover attribute', async () => {
      await mount(page({ tooltip: '<span id="tip" role="tooltip">Bold</span>' }), 'artui-tooltip');

      expect(getTooltip()).toHaveAttribute('popover', 'manual');
    });

    it('gives the tooltip an id when it has none', async () => {
      await mount(page({ tooltip: '<span role="tooltip" popover="manual">Bold</span>' }), 'artui-tooltip');

      expect(getTrigger()).toHaveAccessibleName('Bold');
    });

    it('moves the reference when the kind changes', async () => {
      const host = await mount(
        page({ trigger: '<button type="button" id="trigger" aria-label="Bold text">B</button>' }),
        'artui-tooltip',
      );

      host.setAttribute('kind', 'description');
      await flush();

      expect(getTrigger()).not.toHaveAttribute('aria-labelledby');
    });

    it('wires the control inside a wrapper, such as <artui-button>', async () => {
      await mount(page({ trigger: `<span id="wrapper"><button type="button" id="trigger">${ICON}</button></span>` }), 'artui-tooltip');

      expect(getTrigger()).toHaveAccessibleName('Bold');
    });

    it('writes nothing when the markup is already wired', async () => {
      await mount(page({ trigger: `<button type="button" id="trigger" aria-labelledby="tip">${ICON}</button>` }), 'artui-tooltip');

      expect(getTrigger().getAttributeNames()).toEqual(['type', 'id', 'aria-labelledby']);
    });
  });

  describe('keyboard', () => {
    it('opens on focus, without a delay', async () => {
      await mount(page(), 'artui-tooltip');

      await tabToTrigger();

      expect(isOpen()).toBe(true);
    });

    // Such as focus a dialog hands back after a click closed it.
    it('does not open on focus that follows a mouse action', async () => {
      await mount(page(), 'artui-tooltip');
      setFocusVisible(false);

      getTrigger().focus();

      expect(isOpen()).toBe(false);
    });

    it('closes when focus leaves the trigger', async () => {
      await mount(page(), 'artui-tooltip');
      await tabToTrigger();

      await userEvent.tab();

      expect(isOpen()).toBe(false);
    });

    it('closes on Escape', async () => {
      await mount(page(), 'artui-tooltip');
      await tabToTrigger();

      await userEvent.keyboard('{Escape}');

      expect(isOpen()).toBe(false);
    });

    it('leaves focus on the trigger on Escape', async () => {
      await mount(page(), 'artui-tooltip');
      await tabToTrigger();

      await userEvent.keyboard('{Escape}');

      expect(document.activeElement).toBe(getTrigger());
    });

    // A dialog or popover the trigger is in stays open: one Escape, one layer.
    it('cancels the Escape that closes it', async () => {
      await mount(page(), 'artui-tooltip');
      await tabToTrigger();

      const event = pressEscape(getTrigger());

      expect(event.defaultPrevented).toBe(true);
    });

    it('leaves an Escape alone while it is closed', async () => {
      await mount(page(), 'artui-tooltip');

      const event = pressEscape(getTrigger());

      expect(event.defaultPrevented).toBe(false);
    });

    it('stays closed after Escape while the trigger keeps focus', async () => {
      await mount(page(), 'artui-tooltip');
      await tabToTrigger();
      await userEvent.keyboard('{Escape}');

      getTrigger().dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await flush();

      expect(isOpen()).toBe(false);
    });

    it('opens again when focus comes back after Escape', async () => {
      await mount(page(), 'artui-tooltip');
      await tabToTrigger();
      await userEvent.keyboard('{Escape}');

      await userEvent.tab();
      await userEvent.tab({ shift: true });

      expect(isOpen()).toBe(true);
    });

    // A browser fires toggle in a later task; the shim fires it at once.
    it('closes on Escape pressed before the toggle event arrives', async () => {
      const proto = HTMLElement.prototype;
      const show = proto.showPopover;
      proto.showPopover = function showPopover(this: HTMLElement): void {
        this.setAttribute(POPOVER_OPEN, '');
      };
      await mount(page(), 'artui-tooltip');
      await tabToTrigger();

      pressEscape(getTrigger());
      proto.showPopover = show;

      expect(getTooltip().hasAttribute(POPOVER_OPEN)).toBe(false);
    });

    // Such as a trigger that opens a dialog, which hands focus back on Escape.
    it('opens when focus comes back to a trigger whose press moved focus away', async () => {
      await mount(page(), 'artui-tooltip');
      getTrigger().addEventListener('click', () => (document.getElementById('after') as HTMLElement).focus());
      await tabToTrigger();
      await userEvent.keyboard('{Enter}');

      getTrigger().focus();

      expect(isOpen()).toBe(true);
    });

    it('closes when the trigger is activated with the keyboard', async () => {
      await mount(page(), 'artui-tooltip');
      await tabToTrigger();

      await userEvent.keyboard('{Enter}');

      expect(isOpen()).toBe(false);
    });
  });

  describe('pointer', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    });

    async function mountWithFakeTimers(html: string): Promise<void> {
      document.body.innerHTML = html;
      await vi.advanceTimersByTimeAsync(0);
    }

    it('does not open before the delay', async () => {
      await mountWithFakeTimers(page());

      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY - 50);

      expect(isOpen()).toBe(false);
    });

    it('opens once the pointer has rested on the trigger', async () => {
      await mountWithFakeTimers(page());

      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      expect(isOpen()).toBe(true);
    });

    it('does not open when the pointer leaves before the delay', async () => {
      await mountWithFakeTimers(page());

      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(100);
      moveOut(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      expect(isOpen()).toBe(false);
    });

    it('closes after the pointer leaves', async () => {
      await mountWithFakeTimers(page());
      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      moveOut(getTrigger());
      await vi.advanceTimersByTimeAsync(CLOSE_DELAY);

      expect(isOpen()).toBe(false);
    });

    // WCAG 1.4.13: the pointer can move onto the tooltip to read it, also
    // across the gap between the two.
    it('stays open while the pointer moves across the gap onto the tooltip', async () => {
      await mountWithFakeTimers(page());
      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      moveOut(getTrigger());
      await vi.advanceTimersByTimeAsync(CLOSE_DELAY - 50);
      hover(getTooltip());
      await vi.advanceTimersByTimeAsync(CLOSE_DELAY);

      expect(isOpen()).toBe(true);
    });

    it('closes after the pointer leaves the tooltip', async () => {
      await mountWithFakeTimers(page());
      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);
      moveOut(getTrigger(), getTooltip());
      hover(getTooltip());

      moveOut(getTooltip());
      await vi.advanceTimersByTimeAsync(CLOSE_DELAY);

      expect(isOpen()).toBe(false);
    });

    it('closes when the trigger is pressed', async () => {
      await mountWithFakeTimers(page());
      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      pointer('pointerdown', getTrigger());

      expect(isOpen()).toBe(false);
    });

    it('stays closed after a press while the pointer stays on the trigger', async () => {
      await mountWithFakeTimers(page());
      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);
      pointer('pointerdown', getTrigger());

      getTrigger().focus();
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      expect(isOpen()).toBe(false);
    });

    it('closes on Escape while the pointer stays on the trigger', async () => {
      await mountWithFakeTimers(page());
      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      pressEscape();

      expect(isOpen()).toBe(false);
    });

    it('opens again when the pointer comes back after Escape', async () => {
      await mountWithFakeTimers(page());
      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);
      pressEscape();
      moveOut(getTrigger());

      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      expect(isOpen()).toBe(true);
    });

    it('does not open on touch', async () => {
      await mountWithFakeTimers(page());

      hover(getTrigger(), 'touch');
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      expect(isOpen()).toBe(false);
    });

    it('does not open when a tap focuses the trigger', async () => {
      await mountWithFakeTimers(page());

      pointer('pointerdown', getTrigger(), { pointerType: 'touch' });
      getTrigger().focus();
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      expect(isOpen()).toBe(false);
    });

    it('closes the open tooltip when another one opens', async () => {
      await mountWithFakeTimers(`${page()}${describedPage({ trigger: '<button type="button" id="second">Save</button>', tooltip: '<span id="tip-2" role="tooltip" popover="manual">Saves a draft</span>' })}`);
      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      hover(document.getElementById('second') as HTMLElement);
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      expect(isOpen()).toBe(false);
    });

    it('opens the next tooltip at once while one is open', async () => {
      await mountWithFakeTimers(`${page()}${describedPage({ trigger: '<button type="button" id="second">Save</button>', tooltip: '<span id="tip-2" role="tooltip" popover="manual">Saves a draft</span>' })}`);
      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      hover(document.getElementById('second') as HTMLElement);
      await vi.advanceTimersByTimeAsync(0);

      expect(isOpen(document.getElementById('tip-2') as HTMLElement)).toBe(true);
    });

    it('anchors the tooltip to the trigger when it opens', async () => {
      await mountWithFakeTimers(page());
      hover(getTrigger());
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      expect(getTooltip().style.getPropertyValue('position-anchor')).toBe(getTrigger().style.getPropertyValue('anchor-name'));
    });

    it('stops listening once it leaves the page', async () => {
      await mountWithFakeTimers(page());
      const host = document.querySelector('artui-tooltip') as HTMLElement;
      const trigger = getTrigger();
      const tooltip = getTooltip();
      host.remove();
      document.body.append(trigger, tooltip);

      hover(trigger);
      await vi.advanceTimersByTimeAsync(OPEN_DELAY);

      expect(isOpen(tooltip)).toBe(false);
    });
  });

  describe('a tooltip inside its control', () => {
    it('says to put the tooltip around the control', async () => {
      await mount(`<button type="button"><artui-tooltip kind="label">${ICON}${LABEL_TOOLTIP}</artui-tooltip></button>`, 'artui-tooltip');

      expect(document.querySelector('artui-tooltip')?.getAttribute(ERROR)).toContain('around the <button>');
    });
  });

  describe('correct markup', () => {
    it('reports nothing for an icon button it names', async () => {
      const host = await mount(page(), 'artui-tooltip');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a named button it describes', async () => {
      const host = await mount(describedPage(), 'artui-tooltip');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a link it names', async () => {
      const host = await mount(page({ trigger: `<a href="/code" id="trigger">${ICON}</a>` }), 'artui-tooltip');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a field with a label it describes', async () => {
      const host = await mount(
        `<label for="trigger">Amount</label>${describedPage({ trigger: '<input id="trigger">' })}`,
        'artui-tooltip',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a trigger with aria-disabled', async () => {
      const host = await mount(describedPage({ trigger: '<button type="button" id="trigger" aria-disabled="true">Save</button>' }), 'artui-tooltip');

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('misuse', () => {
    it('reports a missing kind', async () => {
      const host = await mount(page().replace(' kind="label"', ''), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('kind="label"');
    });

    it('reports an unknown kind', async () => {
      const host = await mount(page({ kind: 'name' }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('kind="name" is not a kind');
    });

    it('reports a host without a tooltip', async () => {
      const host = await mount(page({ tooltip: '' }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('role="tooltip"');
    });

    it('reports two tooltips', async () => {
      const host = await mount(page({ tooltip: `${LABEL_TOOLTIP}<span role="tooltip">Italic</span>` }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('one tooltip');
    });

    it('reports a host without a control', async () => {
      const host = await mount(page({ trigger: '' }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('Put the control');
    });

    it('reports two controls', async () => {
      const host = await mount(page({ trigger: `${LABEL_TRIGGER}<button type="button">Italic</button>` }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('one control');
    });

    it('reports a link in the tooltip', async () => {
      const host = await mount(
        describedPage({ tooltip: '<span role="tooltip">Saves a draft. <a href="/help">Learn more</a></span>' }),
        'artui-tooltip',
      );

      expect(host.getAttribute(ERROR)).toContain('<artui-popover>');
    });

    it('reports an empty tooltip', async () => {
      const host = await mount(describedPage({ tooltip: '<span role="tooltip"> </span>' }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('says nothing');
    });

    it('reports a popover type other than manual', async () => {
      const host = await mount(page({ tooltip: '<span id="tip" role="tooltip" popover="hint">Bold</span>' }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('popover="manual"');
    });

    it('reports a trigger that cannot take focus', async () => {
      const host = await mount(describedPage({ trigger: '<span id="trigger">Draft</span>' }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('cannot take focus');
    });

    it('reports a disabled trigger', async () => {
      const host = await mount(describedPage({ trigger: '<button type="button" id="trigger" disabled>Save</button>' }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('aria-disabled="true"');
    });

    it('reports a trigger disabled by its fieldset', async () => {
      const host = await mount(
        `<fieldset disabled>${describedPage()}</fieldset>`,
        'artui-tooltip',
      );

      expect(host.getAttribute(ERROR)).toContain('aria-disabled="true"');
    });

    it('reports a title on the trigger', async () => {
      const host = await mount(describedPage({ trigger: '<button type="button" id="trigger" title="Save it">Save</button>' }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('title');
    });

    it('reports kind="label" on a trigger with text', async () => {
      const host = await mount(page({ trigger: '<button type="button" id="trigger">B</button>' }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('kind="description"');
    });

    it('reports kind="label" on a trigger with aria-label', async () => {
      const host = await mount(page({ trigger: `<button type="button" id="trigger" aria-label="Bold">${ICON}</button>` }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('aria-label');
    });

    it('reports kind="label" on a trigger named by another element', async () => {
      const host = await mount(
        page({ trigger: `<button type="button" id="trigger" aria-labelledby="outer">${ICON}</button>` }),
        'artui-tooltip',
      );

      expect(host.getAttribute(ERROR)).toContain('aria-labelledby');
    });

    it('reports kind="label" on a field', async () => {
      const host = await mount(page({ trigger: '<input id="trigger">' }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('visible label');
    });

    it('reports kind="description" on a trigger without a name', async () => {
      const host = await mount(describedPage({ trigger: `<button type="button" id="trigger">${ICON}</button>` }), 'artui-tooltip');

      expect(host.getAttribute(ERROR)).toContain('kind="label"');
    });

    it('warns when a description repeats the name', async () => {
      await mount(
        describedPage({
          trigger: `<button type="button" id="trigger" aria-label="Bold">${ICON}</button>`,
          tooltip: '<span role="tooltip">Bold</span>',
        }),
        'artui-tooltip',
      );

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('read it twice'));
    });

    it('clears the report once the markup is fixed', async () => {
      const host = await mount(describedPage({ trigger: '<button type="button" id="trigger" disabled>Save</button>' }), 'artui-tooltip');

      getTrigger().removeAttribute('disabled');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });
});
