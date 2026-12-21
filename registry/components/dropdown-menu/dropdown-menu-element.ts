import { getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { ensureId, isAttributeOn, setAttribute } from '../../lib/dom';
import { getNavigationTarget } from '../../lib/roving-focus';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_KEYBOARD, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './dropdown-menu.css';

import type { Problem } from '../../lib/dev-report';
import type { PopoverWithSource } from '../../lib/dom-types';

/** `detail` of the `artui-open-change` event the host fires when the user opens or closes the menu. */
export interface MenuOpenChangeDetail {
  open: boolean;
}

// Matches the min-width in dropdown-menu.css, so a submenu flips whenever even
// the narrowest menu would not fit on the right.
const MIN_MENU_WIDTH = 160;
const EDGE_MARGIN = 4;
const DEFAULT_OFFSET = 4;
const TRIGGER = 'button[commandfor]';
const MENU_GROUP = '[focusgroup~="menu"]';
// A native focusgroup moves focus with these keys itself.
const FOCUSGROUP_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

/**
 * `<artui-menu>` around a menu button and the popover it opens:
 *
 * ```html
 * <artui-menu>
 *   <button type="button" commandfor="account" command="toggle-popover">Account</button>
 *   <div id="account" popover>
 *     <div focusgroup="menu nomemory">
 *       <button type="button">Profile</button>
 *       <hr aria-hidden="true">
 *       <button type="button" commandfor="theme" command="toggle-popover">Theme</button>
 *       <div id="theme" popover>
 *         <div focusgroup="menu nomemory">…</div>
 *       </div>
 *     </div>
 *   </div>
 * </artui-menu>
 * ```
 *
 * The invoker buttons open and close the popovers without script. The
 * element adds the rest of the menu: ARIA state, focus on open, submenu
 * preview and keys, typeahead, closing on activation and focus return. Where
 * the browser has no focusgroup it also sets the menu roles and handles the
 * arrow keys, Home and End. The `open` attribute opens and closes the menu
 * from outside; `artui-open-change` reports the changes the user makes.
 */
export class ArtuiMenuElement extends ArtuiElement {
  #openMenus = new Set<HTMLElement>();
  #appliedOpen: boolean | null = null;
  /** The menu the next open moves focus into. Only keyboard and script opens set it. */
  #menuToEnter: HTMLElement | null = null;
  /** The trigger a pointer pressed, until its click. */
  #pressedTrigger: Element | null = null;
  #isWindowBlurred = false;
  /** Whether the root trigger has been in view since its menu opened. */
  #hasSeenTrigger = false;

  protected sync(): void {
    const needsFallback = !hasNativeFocusgroup();
    for (const trigger of getParts(this).triggers) {
      const menu = getMenuOf(this, trigger);
      if (menu) this.#wire(trigger, menu, needsFallback);
    }
    this.#applyOpenAttribute();
  }

  protected override validate(): Problem | null {
    return getMisuse(this);
  }

  protected override listen(signal: AbortSignal): void {
    // `toggle` does not bubble, so the host listens in the capture phase.
    this.addEventListener('toggle', (event) => this.#handleToggle(event), { capture: true, signal });
    this.addEventListener('pointerdown', (event) => this.#handlePointerDown(event), { capture: true, signal });
    this.addEventListener('click', (event) => blockDisabledItem(this, event), { capture: true, signal });
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.addEventListener('keydown', (event) => this.#handleKeyDown(event), { signal });
    this.addEventListener('focusin', (event) => this.#handleFocusIn(event), { signal });
    this.addEventListener('focusout', (event) => this.#handleFocusOut(event), { signal });
    document.addEventListener('focusin', (event) => this.#handleDocumentFocusIn(event), { signal });
    window.addEventListener('scroll', (event) => this.#handleScroll(event), {
      capture: true,
      passive: true,
      signal,
    });
    window.addEventListener('resize', () => this.#closeAll(), { passive: true, signal });
    window.addEventListener('blur', () => this.#handleWindowBlur(), { signal });
    window.addEventListener('focus', () => this.#handleWindowFocus(), { signal });
  }

  #wire(trigger: HTMLButtonElement, menu: HTMLElement, needsFallback: boolean): void {
    setAttribute(trigger, 'aria-haspopup', 'menu');
    setAttribute(trigger, 'aria-controls', menu.id);
    setAttribute(trigger, 'aria-expanded', String(this.#openMenus.has(menu)));
    const group = getGroup(menu);
    if (!group) return;

    if (!group.hasAttribute('aria-label') && !group.hasAttribute('aria-labelledby')) {
      setAttribute(group, 'aria-labelledby', ensureId(trigger, 'artui-menu-trigger'));
    }
    // Screen readers would count a separator as one of the items.
    for (const separator of group.querySelectorAll(':scope > hr')) setAttribute(separator, 'aria-hidden', 'true');
    if (needsFallback) wireFocusgroupFallback(group);
  }

  // Acts only when the attribute changes, so a user who closes a menu the
  // attribute holds open is not overruled before the owner hears about it.
  #applyOpenAttribute(): void {
    const requested = getRequestedOpen(this);
    if (requested === this.#appliedOpen) return;
    const root = getRootMenu(this);
    if (!root) return;

    this.#appliedOpen = requested;
    if (requested === true && !this.#openMenus.has(root)) {
      // Nothing says which input asked for this open, so it enters the menu
      // as a keyboard open does: Escape and the arrow keys work at once.
      this.#menuToEnter = root;
      this.#show(root, getTriggerOf(this, root));
    }
    if (requested === false) this.#close(root);
  }

  #handleToggle(event: Event): void {
    const menu = event.target as HTMLElement;
    const trigger = getTriggerOf(this, menu);
    if (!trigger) return;

    const isOpen = (event as ToggleEvent).newState === 'open';
    if (isOpen) this.#openMenus.add(menu);
    else this.#openMenus.delete(menu);
    this.update();

    const isRoot = menu === getRootMenu(this);
    if (isOpen) {
      if (isRoot) this.#hasSeenTrigger = isInViewport(trigger);
      placeMenu(menu, trigger, isRoot);
      this.#moveFocusIntoOpenMenu(menu, trigger);
    }
    if (isRoot && getRequestedOpen(this) !== isOpen) {
      this.emit<MenuOpenChangeDetail>('artui-open-change', { open: isOpen });
    }
  }

  // Focus moves here, not on `command`, which fires before the menu opens.
  // A pointer open leaves focus on the trigger: a press does not focus a
  // button in every browser, and the arrow keys must still work from it.
  #moveFocusIntoOpenMenu(menu: HTMLElement, trigger: HTMLElement): void {
    const shouldEnter = this.#menuToEnter === menu;
    this.#menuToEnter = null;
    if (shouldEnter) getItems(menu)[0]?.focus();
    else trigger.focus();
  }

  #handlePointerDown(event: PointerEvent): void {
    this.#pressedTrigger = (event.target as Element).closest(TRIGGER);
    this.#menuToEnter = null;
  }

  #handleClick(event: MouseEvent): void {
    const button = (event.target as Element).closest('button');
    if (!button || !this.contains(button)) return;
    if (button.matches(TRIGGER)) {
      this.#noteTriggerClick(button, event);
      return;
    }
    if (!getMenuContaining(this, button)) return;
    const root = getRootMenu(this);
    if (root) this.#closeAndReturnFocus(root);
  }

  // Enter and Space on a button, and the element's own `click()`, arrive here
  // as clicks without a pointer press first. Those opens enter the menu.
  #noteTriggerClick(trigger: HTMLButtonElement, event: MouseEvent): void {
    const isPointer = trigger === this.#pressedTrigger;
    this.#pressedTrigger = null;
    const menu = getMenuOf(this, trigger);
    if (!menu || isPointer || event.defaultPrevented || this.#openMenus.has(menu)) return;
    this.#menuToEnter = menu;
  }

  #handleKeyDown(event: KeyboardEvent): void {
    this.#pressedTrigger = null;
    const target = event.target as HTMLElement;
    const menu = getMenuContaining(this, target);
    if (menu) {
      this.#handleMenuKey(event, target, menu);
      return;
    }
    if (getParts(this).rootTriggers.includes(target as HTMLButtonElement)) {
      this.#handleTriggerKey(event, target);
    }
  }

  // Enter and Space stay native: the invoker toggles the menu.
  #handleTriggerKey(event: KeyboardEvent, trigger: HTMLElement): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    this.#enter(trigger);
  }

  #handleMenuKey(event: KeyboardEvent, target: HTMLElement, menu: HTMLElement): void {
    const root = getRootMenu(this);
    switch (event.key) {
      case 'Escape':
        // Cancelling the keydown stops the browser's own close request, which
        // would close a second level or skip the focus return.
        event.preventDefault();
        this.#closeAndReturnFocus(menu);
        return;
      case 'ArrowLeft':
        if (menu === root) return;
        event.preventDefault();
        this.#closeAndReturnFocus(menu);
        return;
      case 'ArrowRight':
        if (!getMenuOf(this, target) || isDisabled(target)) return;
        event.preventDefault();
        this.#enter(target);
        return;
      case 'Tab':
        // Focus goes back to the trigger first, so Tab moves on from there
        // instead of from inside a hidden menu.
        if (root) this.#closeAndReturnFocus(root);
        return;
      default:
        moveFocus(event, target, menu);
    }
  }

  // Opening through a click keeps the native invoker as the one open path, so
  // the next click on the trigger closes the menu instead of reopening it.
  #enter(trigger: HTMLElement): void {
    const menu = getMenuOf(this, trigger);
    if (!menu) return;
    if (this.#openMenus.has(menu)) getItems(menu)[0]?.focus();
    else trigger.click();
  }

  // Focus on a submenu trigger previews its submenu; focus stays on the trigger.
  #handleFocusIn(event: FocusEvent): void {
    const trigger = event.target as Element;
    const menu = getSubmenuOf(this, trigger);
    if (!menu || isDisabled(trigger) || this.#isWindowBlurred) return;
    // A pointer press is followed by its click, and the invoker toggles the
    // submenu then. Previewing first would let that click close it again.
    if (trigger === this.#pressedTrigger) return;
    this.#show(menu, trigger as HTMLElement);
  }

  // Focus moving to another item closes the submenu. Focus leaving the page
  // (relatedTarget null) does not: the user comes back to the same state.
  #handleFocusOut(event: FocusEvent): void {
    const menu = getSubmenuOf(this, event.target as Element);
    const next = event.relatedTarget;
    if (!menu || !(next instanceof Node) || menu.contains(next)) return;
    this.#close(menu);
  }

  #handleDocumentFocusIn(event: FocusEvent): void {
    if (this.#openMenus.size === 0 || this.contains(event.target as Node)) return;
    this.#closeAll();
  }

  // The menus are fixed and placed by script, so a scroll moves them along
  // with their triggers. Focusing a trigger can scroll the page while its
  // menu opens, so they close only when a trigger that was in view leaves it.
  #handleScroll(event: Event): void {
    if (this.#openMenus.size === 0 || this.contains(event.target as Node)) return;
    const trigger = getParts(this).rootTriggers[0];
    if (!trigger) return;

    const isTriggerInView = isInViewport(trigger);
    if (this.#hasSeenTrigger && !isTriggerInView) {
      this.#closeAll();
      return;
    }
    this.#hasSeenTrigger ||= isTriggerInView;
    this.#placeOpenMenus();
  }

  // In document order, so a submenu is placed after the menu its trigger sits in.
  #placeOpenMenus(): void {
    const root = getRootMenu(this);
    for (const menu of getParts(this).menus) {
      const trigger = getTriggerOf(this, menu);
      if (trigger && this.#openMenus.has(menu)) placeMenu(menu, trigger, menu === root);
    }
  }

  #handleWindowBlur(): void {
    this.#isWindowBlurred = true;
  }

  // The window's `focus` comes before the focus event of the element that
  // gets focus back, so the flag stays up for that one.
  #handleWindowFocus(): void {
    setTimeout(() => {
      this.#isWindowBlurred = false;
    });
  }

  #closeAll(): void {
    const root = getRootMenu(this);
    if (root && this.#openMenus.size > 0) this.#close(root);
  }

  #closeAndReturnFocus(menu: HTMLElement): void {
    // HTML returns focus only for the outermost popover, so every level does it
    // itself, before hiding, while focus is still inside the menu.
    getTriggerOf(this, menu)?.focus();
    this.#close(menu);
  }

  // The `toggle` event follows a task later, so the open state is recorded
  // here too: a key pressed in between must see the menu as it is.
  #show(menu: HTMLElement, trigger: HTMLElement | null): void {
    if (this.#openMenus.has(menu)) return;
    (menu as PopoverWithSource).showPopover({ source: trigger ?? undefined });
    this.#openMenus.add(menu);
  }

  // Deepest level first, so every menu fires its own toggle and its trigger's
  // aria-expanded follows.
  #close(menu: HTMLElement): void {
    const nested = [...menu.querySelectorAll<HTMLElement>('[popover]')]
      .filter((candidate) => this.#openMenus.has(candidate))
      .reverse();
    for (const open of [...nested, menu]) {
      open.hidePopover();
      this.#openMenus.delete(open);
    }
  }
}

defineElement('artui-menu', ArtuiMenuElement);

interface MenuParts {
  /** Every `<button commandfor>` in the host, submenu triggers included. */
  triggers: HTMLButtonElement[];
  /** Triggers that are not inside a menu. Exactly one is valid. */
  rootTriggers: HTMLButtonElement[];
  /** The popovers the triggers open. */
  menus: HTMLElement[];
}

function getParts(host: HTMLElement): MenuParts {
  const triggers = [...host.querySelectorAll<HTMLButtonElement>(TRIGGER)];
  const menus = triggers
    .map((trigger) => getMenuOf(host, trigger))
    .filter((menu): menu is HTMLElement => menu !== null);
  // Decided by position, not by what resolves: a submenu trigger stays one
  // even while the root trigger's commandfor is wrong.
  const rootTriggers = triggers.filter((trigger) => {
    const popover = trigger.parentElement?.closest('[popover]');
    return !popover || !host.contains(popover);
  });
  return { triggers, rootTriggers, menus };
}

/** The popover inside `host` that `trigger` opens, or null. */
function getMenuOf(host: HTMLElement, trigger: Element): HTMLElement | null {
  const id = trigger.getAttribute('commandfor');
  if (!id) return null;
  const target = (host.getRootNode() as Document | ShadowRoot).getElementById(id);
  return target instanceof HTMLElement && host.contains(target) && target.hasAttribute('popover')
    ? target
    : null;
}

/** The submenu `element` opens when it is a submenu trigger, or null. */
function getSubmenuOf(host: HTMLElement, element: Element): HTMLElement | null {
  if (!element.matches(TRIGGER) || !getMenuContaining(host, element)) return null;
  return getMenuOf(host, element);
}

function getTriggerOf(host: HTMLElement, menu: HTMLElement): HTMLButtonElement | null {
  return getParts(host).triggers.find((trigger) => getMenuOf(host, trigger) === menu) ?? null;
}

function getRootMenu(host: HTMLElement): HTMLElement | null {
  const rootTrigger = getParts(host).rootTriggers[0];
  return rootTrigger ? getMenuOf(host, rootTrigger) : null;
}

/** The innermost menu `element` sits in (or is), or null. */
function getMenuContaining(host: HTMLElement, element: Element): HTMLElement | null {
  const popover = element.closest<HTMLElement>('[popover]');
  return popover && getParts(host).menus.includes(popover) ? popover : null;
}

/** The focusgroup element inside a menu popover that holds its items. */
function getGroup(menu: HTMLElement): HTMLElement | null {
  return menu.querySelector<HTMLElement>(`:scope > ${MENU_GROUP}`);
}

/** What the `open` attribute asks for: true, false, or null when it is absent. */
function getRequestedOpen(host: HTMLElement): boolean | null {
  return host.hasAttribute('open') ? isAttributeOn(host, 'open') : null;
}

/** The menu's own items that can take focus. */
function getItems(menu: HTMLElement): HTMLButtonElement[] {
  return [...(getGroup(menu)?.children ?? [])].filter(
    (child): child is HTMLButtonElement =>
      child instanceof HTMLButtonElement && !child.hidden && !isDisabled(child),
  );
}

function isDisabled(element: Element): boolean {
  return element.getAttribute('aria-disabled') === 'true' || element.hasAttribute('disabled');
}

function hasNativeFocusgroup(): boolean {
  return 'focusGroup' in HTMLElement.prototype;
}

// What a native focusgroup="menu" would infer. Items leave the Tab order,
// because without focusgroup each button is a Tab stop and Tab must leave
// the menu. Explicit roles would block the inference, so this runs only
// where the browser has no focusgroup.
function wireFocusgroupFallback(group: HTMLElement): void {
  setAttribute(group, 'role', 'menu');
  for (const item of group.querySelectorAll(':scope > button')) {
    if (!item.hasAttribute('role')) setAttribute(item, 'role', 'menuitem');
    setAttribute(item, 'tabindex', '-1');
  }
}

// A button with aria-disabled still clicks. Stopping the event at the host
// also stops the native invoker and every handler below, React's onClick
// included.
function blockDisabledItem(host: HTMLElement, event: MouseEvent): void {
  const item = (event.target as Element).closest('button');
  if (!item || !host.contains(item) || !getMenuContaining(host, item) || !isDisabled(item)) return;
  event.preventDefault();
  event.stopPropagation();
}

// Typeahead runs on both paths: focusgroup has none.
function moveFocus(event: KeyboardEvent, target: HTMLElement, menu: HTMLElement): void {
  if (hasNativeFocusgroup() && FOCUSGROUP_KEYS.includes(event.key)) return;
  const items = getItems(menu);
  const current = items.find((item) => item === target) ?? null;
  const next = getNavigationTarget(items, current, event);
  if (!next) return;
  event.preventDefault();
  next.focus();
}

function isInViewport(element: Element): boolean {
  const rect = element.getBoundingClientRect();
  return rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
}

/** Puts a top-level menu below or above its trigger and a submenu beside its trigger. */
function placeMenu(menu: HTMLElement, trigger: HTMLElement, isRoot: boolean): void {
  const rect = trigger.getBoundingClientRect();
  if (isRoot) {
    placeRootMenu(menu, rect);
    return;
  }

  // The gap keeps the two menus' borders apart; pulling up by the padding
  // lines the first item up with the trigger's row.
  const offset = readLengthToken(menu, '--artui-dropdown-sub-offset');
  const padding = readLengthToken(menu, '--artui-dropdown-content-padding');
  const right = rect.left + rect.width + offset;
  const shouldFlip = window.innerWidth - right < MIN_MENU_WIDTH;
  const left = shouldFlip ? Math.max(EDGE_MARGIN, rect.left - offset - MIN_MENU_WIDTH) : right;
  menu.style.top = `${rect.top - padding}px`;
  menu.style.left = `${left}px`;
}

// Below the trigger, unless the menu does not fit there and there is more
// room above. Too tall for the side it gets, it scrolls. Without room on the
// right, its end lines up with the trigger's end.
function placeRootMenu(menu: HTMLElement, trigger: DOMRect): void {
  // Both change the menu's size, so they are set before it is measured.
  // Without its height limit the menu no longer scrolls, and the browser
  // drops its scroll position: it is put back below.
  const { scrollTop } = menu;
  menu.style.setProperty('--artui-dropdown-trigger-width', `${trigger.width}px`);
  menu.style.maxHeight = '';
  const { width, height } = menu.getBoundingClientRect();

  const roomBelow = window.innerHeight - trigger.bottom - EDGE_MARGIN;
  const roomAbove = trigger.top - EDGE_MARGIN;
  const isAbove = height > roomBelow && roomAbove > roomBelow;
  const room = isAbove ? roomAbove : roomBelow;
  // max-height sizes the same box as `height`: without border-box that leaves
  // out the padding and border, which still take room. A menu hidden before
  // its `toggle` arrived has no pixel height, and no frame either.
  const frame = height - (Number.parseFloat(getComputedStyle(menu).height) || height);
  if (height > room) menu.style.maxHeight = `${room - frame}px`;
  menu.scrollTop = scrollTop;
  menu.style.top = `${isAbove ? Math.max(EDGE_MARGIN, trigger.top - height) : trigger.bottom}px`;

  const fitsRight = trigger.left + width <= window.innerWidth - EDGE_MARGIN;
  const left = fitsRight ? trigger.left : trigger.right - width;
  // The start edge wins when the menu is wider than the viewport.
  menu.style.left = `${Math.max(EDGE_MARGIN, Math.min(left, window.innerWidth - EDGE_MARGIN - width))}px`;
}

// Read from the CSS tokens so a theme can change the offsets without script.
// They are read on the menu, so a section of the page can set its own. Any
// length works: the browser resolves the token to pixels through
// scroll-margin, which moves nothing on a menu that is never scrolled to.
function readLengthToken(menu: HTMLElement, name: string): number {
  const { scrollMarginInlineStart } = menu.style;
  menu.style.scrollMarginInlineStart = `var(${name}, ${DEFAULT_OFFSET}px)`;
  const resolved = Number.parseFloat(getComputedStyle(menu).scrollMarginInlineStart);
  menu.style.scrollMarginInlineStart = scrollMarginInlineStart;
  if (!Number.isNaN(resolved)) return resolved;
  // Where nothing is laid out (jsdom), only a pixel value can be read.
  const value = Number.parseFloat(getComputedStyle(menu).getPropertyValue(name));
  return Number.isNaN(value) ? DEFAULT_OFFSET : value;
}

function getMisuse(host: HTMLElement): Problem | null {
  const { triggers, rootTriggers, menus } = getParts(host);
  if (rootTriggers.length === 0) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'It needs a trigger: a <button commandfor="menu-id" command="toggle-popover"> before the menu it opens.',
    };
  }
  if (rootTriggers.length > 1) {
    return { message: 'It has more than one trigger. Give each menu its own <artui-menu>.' };
  }

  const triggerProblem = triggers
    .map((trigger) => getTriggerMisuse(host, trigger, rootTriggers.includes(trigger)))
    .find((problem) => problem !== null);
  if (triggerProblem) return triggerProblem;

  const orphan = [...host.querySelectorAll<HTMLElement>('[popover]')].find((menu) => !menus.includes(menu));
  if (orphan) {
    return {
      wcag: WCAG_KEYBOARD,
      message:
        'A popover has no trigger, so it can never open. Put a <button commandfor="its-id" command="toggle-popover"> right before it.',
    };
  }

  return menus.map(getMenuMisuse).find((problem) => problem !== null) ?? null;
}

function getTriggerMisuse(
  host: HTMLElement,
  trigger: HTMLButtonElement,
  isRoot: boolean,
): Problem | null {
  const subject = isRoot ? 'The trigger' : 'A submenu trigger';
  const id = trigger.getAttribute('commandfor');
  const menu = getMenuOf(host, trigger);
  if (!menu) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `commandfor="${id}" does not point at a popover inside this <artui-menu>. Give the menu id="${id}" and the popover attribute.`,
    };
  }
  if (trigger.getAttribute('command') !== 'toggle-popover') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `${subject} with commandfor="${id}" needs command="toggle-popover", so it opens and closes the menu.`,
    };
  }
  // Browsers give a trigger an implicit aria-details link to a popover that
  // is not its next sibling, and screen readers announce it on the trigger.
  if (trigger.nextElementSibling !== menu) {
    return { message: `Move the popover id="${id}" to right after the button that opens it.` };
  }

  return getNameProblem(trigger, { subject, source: 'text', shouldRejectConflicts: true });
}

function getMenuMisuse(menu: HTMLElement): Problem | null {
  const group = getGroup(menu);
  if (!group) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'A menu needs a <div focusgroup="menu nomemory"> directly inside its popover, around the items.',
    };
  }

  const children = [...group.children];
  const other = children.find(
    (child) => child.localName !== 'button' && child.localName !== 'hr' && !child.hasAttribute('popover'),
  );
  if (other) {
    return {
      wcag: WCAG_KEYBOARD,
      message: `Menu items must be <button> elements, so Enter and Space activate them. Replace the <${other.localName}>.`,
    };
  }
  if (!children.some((child) => child.localName === 'button')) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'A menu has no items. Put <button> elements directly inside its <div focusgroup="menu nomemory">.',
    };
  }
  return null;
}
