import { getAccessibleName, getNameProblem, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { ensureId, getTokenList, setAttribute } from '../../lib/dom';
import { WCAG_KEYBOARD, WCAG_LABELS_OR_INSTRUCTIONS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './tooltip.css';

import type { NameSource } from '../../lib/accessible-name';
import type { Problem } from '../../lib/dev-report';

/**
 * What the tooltip is to its control: `label` names a control without text
 * of its own, such as an icon button; `description` adds to the name a
 * control already has.
 */
export const TOOLTIP_KINDS = ['label', 'description'] as const;

export type TooltipKind = (typeof TOOLTIP_KINDS)[number];

/** The `toggle` field TypeScript 5.9 does not type. */
interface ToggleFields {
  newState: string;
}

// NOTE: not in lib/wcag.ts yet; no other component cites it.
const WCAG_CONTENT_ON_HOVER_OR_FOCUS = '1.4.13';

/** How long the pointer rests on the control before the tooltip opens. */
const OPEN_DELAY = 300;
/** How long the tooltip waits for the pointer to cross the gap onto it. */
const CLOSE_DELAY = 200;

const FOCUSABLE =
  'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"]), [contenteditable]:not([contenteditable="false"])';
const INTERACTIVE = `${FOCUSABLE}, a, iframe, audio[controls], video[controls], [role="button"], [role="link"]`;
const FIELDS = 'input, select, textarea';

let anchorCount = 0;
/** One tooltip shows at a time, as `popover="hint"` would arrange. */
const openTooltips = new Set<ArtuiTooltipElement>();

/**
 * `<artui-tooltip>` around a control and the text that goes with it:
 *
 * ```html
 * <artui-tooltip kind="label">
 *   <button type="button" aria-labelledby="bold-tip"><svg aria-hidden="true">…</svg></button>
 *   <span id="bold-tip" role="tooltip" popover="manual">Bold</span>
 * </artui-tooltip>
 * ```
 *
 * With `kind="label"` the text is the control's name, with
 * `kind="description"` its description. The element writes the reference and
 * the popover attribute when the markup lacks them, and shows the text next
 * to the control in the top layer: when the pointer rests on the control,
 * at once on keyboard focus. It stays while the pointer is on the control or
 * the text, or the control has focus, and closes on Escape and when the
 * control is pressed. It never opens on touch. In development it reports
 * misuse: no kind, a control that cannot take focus or is disabled, a
 * tooltip with links or buttons, and a name that clashes with the kind.
 */
export class ArtuiTooltipElement extends ArtuiElement {
  readonly #anchorName = `--artui-tooltip-${(anchorCount += 1)}`;
  #isOpen = false;
  #isHovered = false;
  #isFocused = false;
  /** Escape or a press closed it; it stays closed until hover and focus have both ended. */
  #isDismissed = false;
  #timer: ReturnType<typeof setTimeout> | undefined;

  protected sync(): void {
    const parts = getParts(this);
    const kind = getKind(this);
    if (!parts || kind === null) return;

    const { control, tooltip } = parts;
    if (!tooltip.hasAttribute('popover')) tooltip.setAttribute('popover', 'manual');
    const id = ensureId(tooltip, 'artui-tooltip');
    if (kind === 'label') {
      removeToken(control, 'aria-describedby', id);
      if (!control.hasAttribute('aria-labelledby')) control.setAttribute('aria-labelledby', id);
    } else {
      removeToken(control, 'aria-labelledby', id);
      addToken(control, 'aria-describedby', id);
    }
    reportWarning(this, getAdvice(this, control, tooltip, kind));
  }

  protected override validate(): Problem | null {
    return getMisuse(this);
  }

  protected override listen(signal: AbortSignal): void {
    // Over and out bubble, so the host sees the pointer cross between the
    // control and the tooltip, whatever a framework renders inside.
    this.addEventListener('pointerover', (event) => this.#handlePointerOver(event), { signal });
    this.addEventListener('pointerout', (event) => this.#handlePointerOut(event), { signal });
    this.addEventListener('pointerdown', (event) => this.#handlePress(event), { signal });
    // Enter and Space press a button without a pointer.
    this.addEventListener('click', (event) => this.#handlePress(event), { signal });
    this.addEventListener('focusin', (event) => this.#handleFocusIn(event), { signal });
    this.addEventListener('focusout', (event) => this.#handleFocusOut(event), { signal });
    // Neither toggle event bubbles.
    this.addEventListener('toggle', (event) => this.#handleToggle(event), { capture: true, signal });
    // A tooltip opened by hover has no focus near it, so Escape is heard on
    // the whole page.
    this.getRootNode().addEventListener('keydown', (event) => this.#handleKeyDown(event as KeyboardEvent), {
      capture: true,
      signal,
    });
    signal.addEventListener('abort', () => {
      clearTimeout(this.#timer);
      this.#isHovered = false;
      this.#isFocused = false;
      openTooltips.delete(this);
    });
  }

  #handlePointerOver(event: PointerEvent): void {
    // A tap is not hover: a touch screen never shows the tooltip.
    if (event.pointerType === 'touch' || this.#isHovered) return;
    this.#isHovered = true;
    // Moving on from one open tooltip to the next shows the next at once.
    const isOtherOpen = [...openTooltips].some((other) => other !== this);
    this.#schedule(this.#isOpen || isOtherOpen ? 0 : OPEN_DELAY);
  }

  #handlePointerOut(event: PointerEvent): void {
    if (event.pointerType === 'touch' || this.contains(event.relatedTarget as Node | null)) return;
    this.#isHovered = false;
    this.#forgetDismissal();
    this.#schedule(CLOSE_DELAY);
  }

  #handlePress(event: Event): void {
    // A press that already moved focus away, such as one that opened a
    // dialog, has nothing left to dismiss. Dismissing anyway would keep the
    // tooltip shut when the dialog hands focus back.
    if (event.type === 'click' && !this.#isFocused && !this.#isHovered) return;
    const control = getParts(this)?.control;
    if (control?.contains(event.target as Node)) this.#dismiss();
  }

  #handleFocusIn(event: FocusEvent): void {
    const control = getParts(this)?.control;
    if (!control?.contains(event.target as Node)) return;
    // Only keyboard focus opens it. Focus that follows a mouse action, such
    // as a dialog closed by a click handing focus back, or the window
    // coming back to the front, does not match :focus-visible.
    this.#isFocused = control.matches(':focus-visible');
    this.#schedule(0);
  }

  #handleFocusOut(event: FocusEvent): void {
    const control = getParts(this)?.control;
    if (!control?.contains(event.target as Node) || control.contains(event.relatedTarget as Node | null)) return;
    this.#isFocused = false;
    this.#forgetDismissal();
    this.#schedule(0);
  }

  #handleKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.#isOpen) return;
    // Cancelling the keydown keeps it from closing a dialog or popover the
    // control is in: one Escape closes one layer.
    event.preventDefault();
    this.#dismiss();
  }

  // Hears a close the element did not make, such as the tooltip leaving the
  // page, which hides a popover.
  #handleToggle(event: Event): void {
    const tooltip = getParts(this)?.tooltip;
    if (!tooltip || event.target !== tooltip) return;
    this.#noteOpen((event as Event & ToggleFields).newState === 'open');
  }

  #noteOpen(isOpen: boolean): void {
    this.#isOpen = isOpen;
    if (isOpen) openTooltips.add(this);
    else openTooltips.delete(this);
  }

  #schedule(delay: number): void {
    clearTimeout(this.#timer);
    const settle = (): void => {
      if (this.isConnected) this.#setOpen(!this.#isDismissed && (this.#isHovered || this.#isFocused));
    };
    if (delay === 0) settle();
    else this.#timer = setTimeout(settle, delay);
  }

  #dismiss(): void {
    this.#isDismissed = true;
    this.#hide();
  }

  #hide(): void {
    clearTimeout(this.#timer);
    this.#setOpen(false);
  }

  #forgetDismissal(): void {
    if (!this.#isHovered && !this.#isFocused) this.#isDismissed = false;
  }

  #setOpen(isOpen: boolean): void {
    const parts = getParts(this);
    if (!parts || isOpen === this.#isOpen || getKind(this) === null) return;
    const { control, tooltip } = parts;
    // The state is noted at once: browsers fire toggle a task later, and an
    // Escape or a press can come before it.
    if (!isOpen) {
      tooltip.hidePopover();
      this.#noteOpen(false);
      return;
    }
    for (const other of openTooltips) if (other !== this) other.#hide();
    control.style.setProperty('anchor-name', this.#anchorName);
    tooltip.style.setProperty('position-anchor', this.#anchorName);
    tooltip.showPopover();
    this.#noteOpen(true);
  }
}

defineElement('artui-tooltip', ArtuiTooltipElement);

interface Parts {
  /** The focusable element the tooltip belongs to: the trigger child, or the one control inside it. */
  control: HTMLElement;
  tooltip: HTMLElement;
}

function getParts(host: HTMLElement): Parts | null {
  const tooltip = host.querySelector<HTMLElement>(':scope > [role="tooltip"]');
  const trigger = getTriggers(host)[0];
  const control = trigger ? getControls(trigger)[0] : undefined;
  return tooltip && control ? { control, tooltip } : null;
}

/** The children that are not the tooltip. */
function getTriggers(host: HTMLElement): HTMLElement[] {
  return [...host.children].filter(
    (child): child is HTMLElement => child instanceof HTMLElement && child.getAttribute('role') !== 'tooltip',
  );
}

/** The trigger when it is focusable, else the focusable elements inside it, as in <artui-button>. */
function getControls(trigger: HTMLElement): HTMLElement[] {
  if (trigger.matches(FOCUSABLE)) return [trigger];
  return [...trigger.querySelectorAll<HTMLElement>(FOCUSABLE)];
}

function getKind(host: HTMLElement): TooltipKind | null {
  const kind = host.getAttribute('kind');
  return (TOOLTIP_KINDS as readonly (string | null)[]).includes(kind) ? (kind as TooltipKind) : null;
}

function getNameSource(control: HTMLElement): NameSource {
  return control.matches(FIELDS) ? 'label' : 'text';
}

function getText(tooltip: HTMLElement): string {
  return (tooltip.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function addToken(element: Element, name: string, token: string): void {
  const tokens = getTokenList(element, name);
  if (!tokens.includes(token)) setAttribute(element, name, [...tokens, token].join(' '));
}

function removeToken(element: Element, name: string, token: string): void {
  const tokens = getTokenList(element, name);
  if (!tokens.includes(token)) return;
  const rest = tokens.filter((current) => current !== token);
  setAttribute(element, name, rest.length > 0 ? rest.join(' ') : null);
}

/**
 * The name the control has without the tooltip. Read from a copy without
 * the aria name attributes, because `sync` has already pointed
 * aria-labelledby at the tooltip.
 */
function getOwnText(control: HTMLElement): string {
  const copy = control.cloneNode(true) as HTMLElement;
  copy.removeAttribute('aria-labelledby');
  copy.removeAttribute('aria-label');
  return getAccessibleName(copy, 'text');
}

function getMisuse(host: HTMLElement): Problem | null {
  const kind = host.getAttribute('kind');
  if (kind === null) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'Say what the tooltip is to its control: kind="label" when it is the name of a control without text, kind="description" when the control has a name.',
    };
  }
  if (getKind(host) === null) {
    return { wcag: WCAG_NAME_ROLE_VALUE, message: `kind="${kind}" is not a kind. Use kind="label" or kind="description".` };
  }
  return getStructureMisuse(host) ?? getTooltipMisuse(host) ?? getControlMisuse(host);
}

function getStructureMisuse(host: HTMLElement): Problem | null {
  const outer = host.parentElement?.closest('button, a[href], [role="button"]');
  if (outer) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `Put <artui-tooltip> around the <${outer.localName}>, not inside it: the control goes first inside <artui-tooltip>, then the tooltip.`,
    };
  }

  const tooltips = host.querySelectorAll(':scope > [role="tooltip"]');
  if (tooltips.length === 0) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'Put the text in <span role="tooltip" popover="manual"> directly inside <artui-tooltip>, after the control.',
    };
  }
  if (tooltips.length > 1) return { message: 'Put one tooltip in each <artui-tooltip>.' };

  const triggers = getTriggers(host);
  if (triggers.length === 0) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'Put the control the tooltip belongs to directly inside <artui-tooltip>, before the tooltip.',
    };
  }
  const controls = triggers.flatMap(getControls);
  if (triggers.length > 1 || controls.length > 1) {
    return { message: 'A tooltip belongs to one control. Give each control its own <artui-tooltip>.' };
  }
  if (controls.length === 0) {
    const trigger = triggers[0] as HTMLElement;
    return {
      wcag: WCAG_KEYBOARD,
      message: `A <${trigger.localName}> cannot take focus, so keyboard users never see its tooltip. Put the tooltip on a button or a link.`,
    };
  }
  return null;
}

function getTooltipMisuse(host: HTMLElement): Problem | null {
  const tooltip = host.querySelector(':scope > [role="tooltip"]') as HTMLElement;
  if (tooltip.querySelector(INTERACTIVE)) {
    return {
      wcag: WCAG_KEYBOARD,
      message:
        'A tooltip holds text only: it closes when the pointer or focus leaves, so nobody can use a link or button in it. Use a popover (<artui-popover>), which opens on press and takes focus.',
    };
  }
  const text = getText(tooltip);
  if (isPlaceholderText(text)) {
    return { wcag: WCAG_NAME_ROLE_VALUE, message: `The tooltip text "${text}" says nothing. Write what the control does.` };
  }
  const popover = tooltip.getAttribute('popover');
  if (popover !== null && popover !== 'manual') {
    return {
      message: `The tooltip has popover="${popover}". Use popover="manual": the element opens and closes the tooltip, the same way in every browser.`,
    };
  }
  return null;
}

function getControlMisuse(host: HTMLElement): Problem | null {
  const { control } = getParts(host) as Parts;
  if (control.matches(':disabled')) {
    return {
      wcag: WCAG_CONTENT_ON_HOVER_OR_FOCUS,
      message:
        'A disabled control gets no hover or focus, so its tooltip never shows. Use aria-disabled="true" instead of disabled, and ignore presses while it is set.',
    };
  }
  if (control.hasAttribute('title')) {
    return {
      wcag: WCAG_CONTENT_ON_HOVER_OR_FOCUS,
      message: 'Remove title from the control: the browser shows it as a second tooltip, on hover only.',
    };
  }
  return getKind(host) === 'label' ? getLabelMisuse(host, control) : getDescriptionMisuse(control);
}

function getLabelMisuse(host: HTMLElement, control: HTMLElement): Problem | null {
  if (control.matches(FIELDS)) {
    return {
      wcag: WCAG_LABELS_OR_INSTRUCTIONS,
      message:
        'A field needs a visible label, not one that shows on hover. Give it a <label>, and use kind="description" for the tooltip.',
    };
  }
  if (control.hasAttribute('aria-label')) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'The control is named by its aria-label, which hides the tooltip from screen readers. Remove aria-label, or use kind="description".',
    };
  }
  const tooltipId = host.querySelector(':scope > [role="tooltip"]')?.id;
  const others = getTokenList(control, 'aria-labelledby').filter((id) => id !== tooltipId);
  if (others.length > 0) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The control has aria-labelledby="${others.join(' ')}", which names it already. Remove it, or use kind="description".`,
    };
  }
  const text = getOwnText(control);
  if (text !== '') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The control has the text "${text}", which names it already. Use kind="description", or hide the text with aria-hidden="true" when it is an icon.`,
    };
  }
  return null;
}

function getDescriptionMisuse(control: HTMLElement): Problem | null {
  const source = getNameSource(control);
  if (getAccessibleName(control, source) === '' && !control.hasAttribute('aria-labelledby')) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'The control has no name, and a description is read after a name. Use kind="label" to make the tooltip its name.',
    };
  }
  return getNameProblem(control, { subject: 'The control', source });
}

// Works, but could be better: logged once, without the error overlay.
function getAdvice(host: HTMLElement, control: HTMLElement, tooltip: HTMLElement, kind: TooltipKind): Problem | null {
  if (kind !== 'description' || getMisuse(host) !== null) return null;
  const name = getAccessibleName(control, getNameSource(control));
  if (name.toLowerCase() !== getText(tooltip).toLowerCase()) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The tooltip says "${name}", the control's name, so screen readers read it twice. Use kind="label" and take the name off the control.`,
  };
}
