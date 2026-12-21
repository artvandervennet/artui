import { getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { isAttributeOn, setAttribute } from '../../lib/dom';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_KEYBOARD, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './popover.css';

import type { Problem } from '../../lib/dev-report';
import type { PopoverWithSource } from '../../lib/dom-types';

/** `detail` of the `artui-open-change` event the host fires when the user opens or closes the popover. */
export interface PopoverOpenChangeDetail {
  open: boolean;
}

/** Where the panel sits: top and bottom follow the block axis, start and end the text direction. */
export const POPOVER_PLACEMENTS = [
  'bottom-start',
  'bottom',
  'bottom-end',
  'top-start',
  'top',
  'top-end',
  'start',
  'end',
] as const;

export type PopoverPlacement = (typeof POPOVER_PLACEMENTS)[number];

/** The `toggle` and `beforetoggle` fields TypeScript 5.9 does not type. */
interface ToggleFields {
  newState: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
const MENU_CONTENT = '[role="menu"], [role="menubar"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [focusgroup~="menu"]';
const OPENING_COMMANDS = ['toggle-popover', 'show-popover'];
const POPOVER_COMMANDS = [...OPENING_COMMANDS, 'hide-popover'];

let anchorCount = 0;

/**
 * `<artui-popover>` around the panel a button opens:
 *
 * ```html
 * <button type="button" popovertarget="delivery">Delivery</button>
 * <artui-popover placement="bottom-start">
 *   <div id="delivery" popover>…</div>
 * </artui-popover>
 * ```
 *
 * The button opens and closes the panel without script, and the browser
 * gives it the top layer, light dismiss, Escape and focus return. The element
 * adds what is missing: it anchors the panel to the button that opened it,
 * keeps `aria-expanded` and `aria-haspopup` on the triggers in step, moves
 * focus into a panel with controls, closes the panel when focus leaves it,
 * returns focus where Safari loses it, and reports misuse in development.
 * The `open` attribute opens and closes it from outside; `artui-open-change`
 * reports the changes the user makes.
 */
export class ArtuiPopoverElement extends ArtuiElement {
  readonly #anchorName = `--artui-popover-${(anchorCount += 1)}`;
  #isOpen = false;
  #appliedOpen: boolean | null = null;
  /** The trigger that last opened the panel: its anchor and its focus return target. */
  #opener: HTMLButtonElement | null = null;
  #anchoredTrigger: HTMLElement | null = null;
  #hasReadPanel = false;

  protected sync(): void {
    this.#applyOffset();
    const panel = getPanel(this);
    if (!panel) return;

    const isDialog = isDialogPanel(panel);
    const triggers = getTriggers(this, panel);
    if (!this.#hasReadPanel) this.#readPanel(panel, triggers);
    for (const trigger of triggers) {
      setAttribute(trigger, 'aria-expanded', String(this.#isOpen));
      setAttribute(trigger, 'aria-haspopup', isDialog ? 'dialog' : null);
    }
    this.#applyOpenAttribute(panel, triggers);
    reportWarning(this, getAdvice(this, panel, triggers, this.#isOpen));
  }

  protected override validate(): Problem | null {
    return getMisuse(this, this.#isOpen);
  }

  protected override listen(signal: AbortSignal): void {
    this.#hasReadPanel = false;
    const root = this.getRootNode();
    // The trigger can sit anywhere on the page. Capture runs before the
    // button's own activation opens the panel.
    root.addEventListener('click', (event) => this.#noteOpener(event), { capture: true, signal });
    root.addEventListener('focusin', (event) => this.#handleFocusIn(event), { signal });
    // Neither event bubbles, so the host listens in the capture phase.
    this.addEventListener('beforetoggle', (event) => this.#handleBeforeToggle(event), { capture: true, signal });
    this.addEventListener('toggle', (event) => this.#handleToggle(event), { capture: true, signal });
  }

  // On each connect: the panel may have opened before the element was defined
  // (a press before the script loaded), or closed while the host was detached
  // and missed its toggle event.
  #readPanel(panel: HTMLElement, triggers: HTMLButtonElement[]): void {
    this.#hasReadPanel = true;
    this.#isOpen = isPopoverOpen(panel);
    if (this.#isOpen) this.#anchorTo(this.#opener ?? triggers[0] ?? null, panel);
  }

  #applyOffset(): void {
    const offset = this.getAttribute('offset');
    const value = offset !== null && isNumber(offset) ? `${offset}px` : '';
    if (this.style.getPropertyValue('--artui-popover-offset') === value) return;
    if (value) this.style.setProperty('--artui-popover-offset', value);
    else this.style.removeProperty('--artui-popover-offset');
  }

  // Acts only when the attribute changes, so a user who closes a popover the
  // attribute holds open is not overruled before the owner hears about it.
  #applyOpenAttribute(panel: HTMLElement, triggers: HTMLButtonElement[]): void {
    const requested = getRequestedOpen(this);
    if (requested === this.#appliedOpen || !panel.hasAttribute('popover')) return;
    this.#appliedOpen = requested;

    if (requested === true && !this.#isOpen) {
      // The source gives the panel the trigger's focus navigation scope, so
      // Tab moves from the trigger into the panel and back out after it.
      this.#opener ??= triggers[0] ?? null;
      (panel as PopoverWithSource).showPopover({ source: this.#opener ?? undefined });
      this.#isOpen = true;
    }
    if (requested === false && this.#isOpen) panel.hidePopover();
  }

  #noteOpener(event: Event): void {
    const panel = getPanel(this);
    const button = (event.target as Element | null)?.closest?.('button');
    if (panel && button && getTriggers(this, panel).includes(button)) this.#opener = button;
  }

  // `beforetoggle` comes synchronously before the panel is shown, so the
  // anchor is in place for its first frame.
  #handleBeforeToggle(event: Event): void {
    const panel = getPanel(this);
    if (!panel || event.target !== panel || (event as Event & ToggleFields).newState !== 'open') return;
    this.#anchorTo(this.#opener ?? getTriggers(this, panel)[0] ?? null, panel);
  }

  #anchorTo(trigger: HTMLElement | null, panel: HTMLElement): void {
    const previous = this.#anchoredTrigger;
    if (previous && previous !== trigger && previous.style.getPropertyValue('anchor-name') === this.#anchorName) {
      previous.style.removeProperty('anchor-name');
    }
    this.#anchoredTrigger = trigger;
    if (!trigger) return;
    trigger.style.setProperty('anchor-name', this.#anchorName);
    panel.style.setProperty('position-anchor', this.#anchorName);
  }

  #handleToggle(event: Event): void {
    const panel = getPanel(this);
    if (!panel || event.target !== panel) return;

    const isOpen = (event as Event & ToggleFields).newState === 'open';
    this.#isOpen = isOpen;
    this.update();
    if (isOpen) this.#moveFocusIn(panel);
    else this.#returnFocus(panel);
    if (getRequestedOpen(this) !== isOpen) this.emit<PopoverOpenChangeDetail>('artui-open-change', { open: isOpen });
  }

  // A panel of text leaves focus on the trigger, so a screen reader reads on
  // into it, as with a toggletip. The browser has already focused the
  // content of a <dialog popover> and an autofocus control.
  #moveFocusIn(panel: HTMLElement): void {
    const closeButtons = getCloseButtons(panel);
    const active = this.#getActiveElement();
    if (active && active !== panel && panel.contains(active) && !closeButtons.includes(active as HTMLElement)) return;

    const content = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (element) => !closeButtons.includes(element),
    );
    const target =
      panel.querySelector<HTMLElement>('[autofocus]') ??
      content[0] ??
      (isDialogPanel(panel) ? (closeButtons[0] ?? panel) : null);
    if (target === panel && !panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
    target?.focus();
  }

  // The browser returns focus on close, except where the trigger never got
  // focus (Safari does not focus a clicked button). Step in only then.
  #returnFocus(panel: HTMLElement): void {
    const target = this.#opener ?? getTriggers(this, panel)[0];
    if (!target?.isConnected) return;
    const active = this.#getActiveElement();
    const isFocusLost = active === null || active === document.body || panel.contains(active);
    if (isFocusLost) target.focus();
  }

  // An open panel would cover what Tab moves to next (WCAG 2.4.11), so it
  // closes, as a click elsewhere closes it. A manual popover stays.
  #handleFocusIn(event: Event): void {
    const panel = getPanel(this);
    if (!this.#isOpen || !panel || panel.getAttribute('popover') === 'manual') return;
    const target = event.target as Node;
    if (panel.contains(target) || getTriggers(this, panel).includes(target as HTMLButtonElement)) return;
    panel.hidePopover();
  }

  #getActiveElement(): Element | null {
    return (this.getRootNode() as Document | ShadowRoot).activeElement;
  }
}

defineElement('artui-popover', ArtuiPopoverElement);

/** The panel: the first child with the popover attribute. */
function getPanel(host: HTMLElement): HTMLElement | null {
  return host.querySelector<HTMLElement>(':scope > [popover]');
}

function isDialogPanel(panel: HTMLElement): boolean {
  return panel.localName === 'dialog' || panel.getAttribute('role') === 'dialog';
}

/** Elements outside the panel whose popovertarget or commandfor names it, whatever they are. */
function getInvokers(host: HTMLElement, panel: HTMLElement): Element[] {
  if (!panel.id) return [];
  const root = host.getRootNode() as Document | ShadowRoot;
  return [...root.querySelectorAll('[popovertarget], [commandfor]')].filter((element) => {
    if (panel.contains(element)) return false;
    if (element.getAttribute('popovertarget') === panel.id) return true;
    return element.getAttribute('commandfor') === panel.id && isPopoverCommand(element);
  });
}

/** The buttons that open the panel. */
function getTriggers(host: HTMLElement, panel: HTMLElement): HTMLButtonElement[] {
  return getInvokers(host, panel).filter(
    (element): element is HTMLButtonElement =>
      element instanceof HTMLButtonElement &&
      (element.hasAttribute('popovertarget')
        ? element.getAttribute('popovertargetaction') !== 'hide'
        : OPENING_COMMANDS.includes(element.getAttribute('command') ?? '')),
  );
}

// A commandfor button aimed at the panel with a dialog command is a misused
// trigger; one with a custom --command belongs to the page.
function isPopoverCommand(element: Element): boolean {
  return !(element.getAttribute('command') ?? '').startsWith('--');
}

/** Buttons inside the panel that close it. */
function getCloseButtons(panel: HTMLElement): HTMLElement[] {
  return [...panel.querySelectorAll<HTMLElement>('button')].filter((button) => {
    const target = button.getAttribute('popovertarget') ?? button.getAttribute('commandfor');
    if (target !== panel.id) return false;
    const action = button.getAttribute('popovertargetaction') ?? button.getAttribute('command');
    return action === 'hide' || action === 'hide-popover' || action === 'toggle' || action === 'toggle-popover';
  });
}

function isPopoverOpen(panel: HTMLElement): boolean {
  try {
    return panel.matches(':popover-open');
  } catch {
    // jsdom does not parse :popover-open.
    return false;
  }
}

/** What the `open` attribute asks for: true, false, or null when it is absent. */
function getRequestedOpen(host: HTMLElement): boolean | null {
  return host.hasAttribute('open') ? isAttributeOn(host, 'open') : null;
}

function isNumber(value: string): boolean {
  return value.trim() !== '' && Number.isFinite(Number(value));
}

function getMisuse(host: HTMLElement, isOpen: boolean): Problem | null {
  const panel = getPanel(host);
  if (!panel) {
    return host.firstElementChild
      ? {
          wcag: WCAG_NAME_ROLE_VALUE,
          message: 'The panel needs the popover attribute: <div id="panel-id" popover>.',
        }
      : {
          wcag: WCAG_NAME_ROLE_VALUE,
          message: 'Put the panel directly inside <artui-popover>: <div id="panel-id" popover>…</div>.',
        };
  }
  return getHostMisuse(host, panel) ?? getTriggerMisuse(host, panel) ?? getPanelMisuse(panel, isOpen);
}

function getHostMisuse(host: HTMLElement, panel: HTMLElement): Problem | null {
  if (host.querySelectorAll(':scope > [popover]').length > 1) {
    return { message: 'Put one panel in each <artui-popover>.' };
  }
  const placement = host.getAttribute('placement');
  if (placement !== null && !(POPOVER_PLACEMENTS as readonly string[]).includes(placement)) {
    return { message: `placement="${placement}" is not a placement. Use one of: ${POPOVER_PLACEMENTS.join(', ')}.` };
  }
  const offset = host.getAttribute('offset');
  if (offset !== null && !isNumber(offset)) {
    return { message: `offset="${offset}" is not a number. Give the gap in CSS pixels, such as offset="8".` };
  }
  if (panel.getAttribute('popover') === 'hint') {
    return {
      message:
        'popover="hint" makes a tooltip, which <artui-popover> does not offer: interestfor, which opens a hint on hover and focus, is missing in Firefox and Safari. Use popover, and a button that opens it on press.',
    };
  }
  if (!panel.id) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'Give the panel an id, and point a <button popovertarget="panel-id"> at it.',
    };
  }
  return null;
}

function getTriggerMisuse(host: HTMLElement, panel: HTMLElement): Problem | null {
  const invokers = getInvokers(host, panel);
  const notButton = invokers.find((element) => !(element instanceof HTMLButtonElement));
  if (notButton) {
    return {
      wcag: WCAG_KEYBOARD,
      message: `A <${notButton.localName}> with popovertarget or commandfor does nothing: only a <button> opens a popover. Make it a <button type="button">.`,
    };
  }
  const wrongCommand = invokers.find(
    (element) => element.hasAttribute('commandfor') && !POPOVER_COMMANDS.includes(element.getAttribute('command') ?? ''),
  );
  if (wrongCommand) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The button with commandfor="${panel.id}" needs command="toggle-popover", so it opens and closes the popover.`,
    };
  }

  const triggers = getTriggers(host, panel);
  if (triggers.length === 0) {
    return {
      wcag: WCAG_KEYBOARD,
      message: `No button opens the popover. Add <button type="button" popovertarget="${panel.id}">.`,
    };
  }
  if (triggers.some((trigger) => trigger.contains(host))) {
    return {
      message: 'The panel sits inside the button that opens it, so a click in the panel closes it. Move it after the button.',
    };
  }
  // A panel inside a popover its trigger is not in: pressing the trigger
  // light-dismisses that popover, and the panel with it.
  const outer = host.parentElement?.closest('[popover]');
  if (outer && triggers.some((trigger) => !outer.contains(trigger))) {
    return {
      wcag: WCAG_KEYBOARD,
      message:
        'The panel sits inside another popover that its trigger is not in, which breaks light dismiss. Put the trigger in that popover too, or move the panel out of it.',
    };
  }
  const names = triggers.map((trigger) =>
    getNameProblem(trigger, { subject: 'The button that opens the popover', source: 'text', shouldRejectConflicts: true }),
  );
  return names.find((problem) => problem !== null) ?? null;
}

function getPanelMisuse(panel: HTMLElement, isOpen: boolean): Problem | null {
  const role = panel.getAttribute('role');
  if (role === 'menu' || role === 'menubar' || panel.querySelector(MENU_CONTENT)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'This panel is a menu. Use dropdown-menu (<artui-menu>), which gives menus their keys and roles.',
    };
  }
  if (role !== null && role !== 'group' && role !== 'dialog') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `role="${role}" is not a popover role. Leave role out, or use role="group" or role="dialog" with a name.`,
    };
  }
  if (role === 'group') return getNameProblem(panel, { subject: 'The popover group' });
  // Checked only while open: the name often follows what the panel shows.
  if (isOpen && isDialogPanel(panel)) return getNameProblem(panel, { subject: 'The popover dialog' });
  if (panel.getAttribute('popover') === 'manual' && getCloseButtons(panel).length === 0) {
    return {
      wcag: WCAG_KEYBOARD,
      message: `Nothing closes this manual popover: Escape and a click elsewhere do not. Add <button type="button" commandfor="${panel.id}" command="hide-popover"> inside it.`,
    };
  }
  return null;
}

// Works, but could be better: logged once, without the error overlay.
function getAdvice(host: HTMLElement, panel: HTMLElement, triggers: HTMLButtonElement[], isOpen: boolean): Problem | null {
  if (isDialogPanel(panel) && panel.id && getCloseButtons(panel).length === 0) {
    return {
      wcag: WCAG_KEYBOARD,
      message: `A dialog popover should have a visible close button: <button type="button" commandfor="${panel.id}" command="hide-popover" aria-label="Close">.`,
    };
  }
  const isText = panel.querySelector(FOCUSABLE) === null;
  if (isOpen && isText && !isDialogPanel(panel) && !triggers.some((trigger) => trigger.nextElementSibling === host)) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'Focus stays on the trigger of a text panel, so a screen reader reads on from there. Put <artui-popover> right after its trigger.',
    };
  }
  return null;
}
