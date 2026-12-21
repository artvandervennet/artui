import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { setAttribute } from '../../lib/dom';
import { getNavigationTarget } from '../../lib/roving-focus';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_KEYBOARD, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './toolbar.css';

import type { Problem } from '../../lib/dev-report';

export const TOOLBAR_ORIENTATIONS = ['horizontal', 'vertical'] as const;

export type ToolbarOrientation = (typeof TOOLBAR_ORIENTATIONS)[number];

/**
 * Set by the React and Vue layers until they have hydrated, so the element
 * writes nothing to controls the framework is still comparing with its
 * server HTML.
 */
export const HYDRATING_ATTRIBUTE = 'data-artui-hydrating';

/** The axis a control's own arrow keys work along: both, one, or none. */
type Axis = ToolbarOrientation | 'both';

// Everything that can take focus. Bare [tabindex], so a control the toolbar
// set to tabindex="-1" is still found on the next update.
const CONTROLS =
  'a[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]';
const SEPARATORS = '[role="separator"], hr';
const GROUPS = '[role="group"]';
// Anything inside these belongs to another widget: a menu's items, a popover's
// content, a nested toolbar.
const OTHER_WIDGETS = '[popover], dialog, [inert], artui-toolbar, [role="toolbar"]';
// A control inside one of these moves between its siblings with the arrow keys itself.
const COMPOSITES =
  '[role="radiogroup"], [role="tablist"], [role="listbox"], [role="menubar"], [role="grid"], [role="tree"], [role="treegrid"]';
// Inputs with segments or steps: Left and Right move the caret or segment, Up and Down change the value.
const SPIN_INPUT_TYPES = ['number', 'date', 'time', 'datetime-local', 'month', 'week'];
const BUTTON_INPUT_TYPES = ['button', 'submit', 'reset', 'checkbox', 'image', 'color', 'file'];
const NEXT_KEYS = { horizontal: 'ArrowRight', vertical: 'ArrowDown' };
const PREVIOUS_KEYS = { horizontal: 'ArrowLeft', vertical: 'ArrowUp' };
const KEY_NAMES = { horizontal: 'Left and Right', vertical: 'Up and Down' };
const MIN_CONTROLS = 3;

/**
 * `<artui-toolbar aria-label>` around a row of controls, any mix of buttons,
 * toggles, menu buttons, links and form controls, with `role="group"`
 * clusters and `role="separator"` rules between them:
 *
 * ```html
 * <artui-toolbar aria-label="Text formatting">
 *   <button type="button">Undo</button>
 *   <div role="separator"></div>
 *   <div role="group" aria-label="Style">…</div>
 * </artui-toolbar>
 * ```
 *
 * The toolbar is one Tab stop, following the WAI-ARIA APG toolbar pattern:
 * the element gives the control that last had focus tabindex="0" and every
 * other one tabindex="-1"; after a control that keeps the arrow keys, such
 * as a text field, the first control is the Tab stop again. Left and Right (Up and Down with
 * `orientation="vertical"`) move between the controls, wrapping at the
 * ends and swapped in right-to-left text; Home and End go to the ends.
 * A key a control needs itself stays with it: the caret keys of a text
 * field, Up and Down of a select, and any key a control already handled,
 * such as a menu button opening its menu. Controls with
 * `aria-disabled="true"` keep focus, and the element ignores clicks on
 * them. It sets `role="toolbar"`, `aria-orientation` and each separator's
 * `aria-orientation` itself.
 */
export class ArtuiToolbarElement extends ArtuiElement {
  /** The control that last had focus, the Tab stop while it can take focus. */
  #active: HTMLElement | null = null;

  protected sync(): void {
    if (!this.hasAttribute('role')) setAttribute(this, 'role', 'toolbar');
    const orientation = getOrientation(this);
    setAttribute(this, 'aria-orientation', orientation);
    if (this.hasAttribute(HYDRATING_ATTRIBUTE)) return;

    const separatorOrientation = orientation === 'horizontal' ? 'vertical' : 'horizontal';
    for (const separator of getOwn(this, SEPARATORS)) setAttribute(separator, 'aria-orientation', separatorOrientation);

    const controls = getOwn(this, CONTROLS);
    const tabStop = this.#getTabStop(controls);
    for (const control of controls) setAttribute(control, 'tabindex', control === tabStop ? '0' : '-1');
  }

  protected override validate(): Problem | null {
    const controls = getOwn(this, CONTROLS);
    reportWarning(this, getWarning(controls, getOrientation(this)));
    return getHostProblem(this) ?? getGroupProblem(this);
  }

  protected override listen(signal: AbortSignal): void {
    // Capture, so a press on an aria-disabled control is stopped before any
    // handler on it, a framework's root listener included.
    this.addEventListener('click', (event) => this.#handleClickCapture(event), { capture: true, signal });
    this.addEventListener('focusin', (event) => this.#makeTabStop(event.target), { signal });
    this.addEventListener('focusout', (event) => this.#handleFocusOut(event), { signal });
    this.addEventListener('keydown', (event) => this.#handleKeyDown(event), { signal });
  }

  #getTabStop(controls: HTMLElement[]): HTMLElement | null {
    const reachable = controls.filter(isReachable);
    if (this.#active && reachable.includes(this.#active)) return this.#active;
    return reachable.find((control) => !isAriaDisabled(control)) ?? reachable[0] ?? null;
  }

  // Safari does not focus a button on click, so a click moves the Tab stop too.
  #handleClickCapture(event: MouseEvent): void {
    const control = getOwn(this, CONTROLS).find((candidate) => candidate.contains(event.target as Node));
    if (!control) return;
    this.#makeTabStop(control);
    if (!isAriaDisabled(control)) return;
    event.preventDefault();
    event.stopPropagation();
  }

  #makeTabStop(target: EventTarget | null): void {
    if (!(target instanceof HTMLElement) || target === this.#active || !getOwn(this, CONTROLS).includes(target)) return;
    this.#active = target;
    this.update();
  }

  // A control that keeps the toolbar's arrow keys, such as a text field,
  // would trap the keyboard as the Tab stop: coming back to it, only Tab
  // could leave it again. So focus leaving the toolbar from one hands the
  // Tab stop back to the first control.
  #handleFocusOut(event: FocusEvent): void {
    if (!this.#active || this.contains(event.relatedTarget as Node | null)) return;
    if (!usesToolbarKeys(this.#active, getOrientation(this))) return;
    this.#active = null;
    this.update();
  }

  #handleKeyDown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const orientation = getOrientation(this);
    // Only the toolbar's own keys: getNavigationTarget would also search by a typed letter.
    if (![NEXT_KEYS[orientation], PREVIOUS_KEYS[orientation], 'Home', 'End'].includes(event.key)) return;

    const controls = getOwn(this, CONTROLS);
    const current = controls.find((control) => control === event.target);
    if (!current || isOwnKey(current, event.key)) return;

    const target = getNavigationTarget(controls.filter(isReachable), current, event, {
      orientation,
      isRtl: orientation === 'horizontal' && this.matches(':dir(rtl)'),
    });
    if (!target || target === current) return;
    event.preventDefault();
    target.focus();
  }
}

defineElement('artui-toolbar', ArtuiToolbarElement);

function getOrientation(host: HTMLElement): ToolbarOrientation {
  return host.getAttribute('orientation') === 'vertical' ? 'vertical' : 'horizontal';
}

// The matches of `selector` that belong to this toolbar, in document order.
function getOwn(host: HTMLElement, selector: string): HTMLElement[] {
  return Array.from(host.querySelectorAll<HTMLElement>(selector)).filter((element) => {
    const container = element.parentElement?.closest(OTHER_WIDGETS);
    return !container || !host.contains(container) || container === host;
  });
}

// Focus can land on it: rendered, not hidden and not natively disabled.
function isReachable(control: HTMLElement): boolean {
  return control.checkVisibility() && !control.matches(':disabled') && !control.hasAttribute('inert');
}

function isAriaDisabled(control: HTMLElement): boolean {
  return control.getAttribute('aria-disabled') === 'true';
}

// Whether `key` operates the control itself rather than moving through the toolbar.
function isOwnKey(control: HTMLElement, key: string): boolean {
  if (key === 'Home' || key === 'End') return usesHomeAndEnd(control);
  const axis = getOwnAxis(control);
  const keyAxis = key === 'ArrowLeft' || key === 'ArrowRight' ? 'horizontal' : 'vertical';
  return axis === 'both' || axis === keyAxis;
}

// Which arrow keys the control needs to work, after the APG toolbar pattern:
// a text field the caret keys, a select or spin button Up and Down, a slider
// those along its own axis.
function getOwnAxis(control: HTMLElement): Axis | null {
  if (control.closest(COMPOSITES)) return 'both';
  if (control.matches('textarea, [contenteditable]:not([contenteditable="false"]), input[type="radio"]')) return 'both';
  if (control.matches('input[type="range"], [role="slider"]')) return getSliderAxis(control);
  if (control instanceof HTMLInputElement) return getInputAxis(control);
  if (control.matches('select, [role="spinbutton"], [role="combobox"], [aria-haspopup="menu"], [aria-haspopup="listbox"], [aria-haspopup="true"]')) {
    return 'vertical';
  }
  return null;
}

// Whether the control needs both arrow keys the toolbar moves with.
function usesToolbarKeys(control: HTMLElement, orientation: ToolbarOrientation): boolean {
  const axis = getOwnAxis(control);
  return axis === 'both' || axis === orientation;
}

function getInputAxis(input: HTMLInputElement): Axis | null {
  const type = (input.getAttribute('type') ?? '').toLowerCase();
  if (SPIN_INPUT_TYPES.includes(type)) return 'both';
  return BUTTON_INPUT_TYPES.includes(type) ? null : 'horizontal';
}

function getSliderAxis(slider: HTMLElement): ToolbarOrientation {
  const isVertical =
    slider.getAttribute('aria-orientation') === 'vertical' || getComputedStyle(slider).getPropertyValue('writing-mode').startsWith('vertical');
  return isVertical ? 'vertical' : 'horizontal';
}

function usesHomeAndEnd(control: HTMLElement): boolean {
  const axis = getOwnAxis(control);
  return axis !== null && !control.matches('input[type="radio"], [aria-haspopup]');
}

function getHostProblem(host: HTMLElement): Problem | null {
  const role = host.getAttribute('role');
  if (role !== null && role !== 'toolbar') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `role="${role}" replaces the toolbar role. Remove it: the element gives the host role="toolbar".`,
    };
  }
  const orientation = host.getAttribute('orientation');
  if (orientation !== null && !(TOOLBAR_ORIENTATIONS as readonly string[]).includes(orientation)) {
    return { message: `orientation="${orientation}" is not supported. Use "horizontal" or "vertical".` };
  }
  return getNameProblem(host, { subject: 'The toolbar', shouldRejectConflicts: true });
}

function getGroupProblem(host: HTMLElement): Problem | null {
  for (const group of getOwn(host, GROUPS)) {
    const problem = getNameProblem(group, { subject: 'A group in the toolbar' });
    if (problem) return { ...problem, wcag: WCAG_INFO_AND_RELATIONSHIPS };
  }
  return null;
}

// One warning at a time: the report keeps one message per element.
function getWarning(controls: HTMLElement[], orientation: ToolbarOrientation): Problem | null {
  if (controls.length < MIN_CONTROLS) {
    return {
      message: `The toolbar holds ${controls.length} control${controls.length === 1 ? '' : 's'}. Use a toolbar for 3 or more controls (WAI-ARIA APG); leave fewer as separate buttons.`,
    };
  }

  const disabled = controls.find((control) => control.matches(':disabled'));
  if (disabled) {
    return {
      message: `The ${describe(disabled)} is disabled, so the arrow keys skip it and screen reader users never hear it is there. In a toolbar use aria-disabled="true" instead (focusableWhenDisabled on Button): it stays focusable and the toolbar ignores clicks on it.`,
    };
  }

  const blocking = controls.filter((control) => usesToolbarKeys(control, orientation));
  if (blocking.length > 1) {
    return {
      wcag: WCAG_KEYBOARD,
      message: `${blocking.length} controls use the ${KEY_NAMES[orientation]} arrow keys themselves (${blocking.map(describe).join(', ')}), so the toolbar's arrow keys stop at each. Keep one, as the last control (WAI-ARIA APG), and move the others out of the toolbar.`,
    };
  }
  const [only] = blocking;
  if (only && only !== controls.at(-1)) {
    return {
      wcag: WCAG_KEYBOARD,
      message: `The ${describe(only)} uses the ${KEY_NAMES[orientation]} arrow keys itself, so the toolbar's arrow keys stop there. Make it the last control in the toolbar (WAI-ARIA APG).`,
    };
  }
  return null;
}

function describe(control: HTMLElement): string {
  const type = control instanceof HTMLInputElement ? ` type="${control.type}"` : '';
  const name = getAccessibleName(control, control.localName === 'button' || control.localName === 'a' ? 'text' : 'none');
  return `<${control.localName}${type}>${name ? ` "${name}"` : ''}`;
}
