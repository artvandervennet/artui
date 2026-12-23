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

/** The box a top-level menu opens against: its trigger, the focused element or the pointer. */
type Anchor = Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right' | 'width'>;

// Matches the min-width in dropdown-menu.css, so a submenu flips whenever even
// the narrowest menu would not fit on the right.
const MIN_MENU_WIDTH = 160;
const EDGE_MARGIN = 4;
const DEFAULT_OFFSET = 4;
const TRIGGER = 'button[commandfor]';
const CONTEXT_TRIGGER = '[data-artui-context-trigger]';
const HOSTS = 'artui-menu, artui-menubar';
const MENU_GROUP = '[focusgroup~="menu"]';
// A native focusgroup moves focus with these keys itself.
const FOCUSGROUP_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
// What can take focus from the Tab key, so a context area holding one can be reached.
const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex^="-"]), [contenteditable]:not([contenteditable="false"])';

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
 *
 * In place of the button, a `<div data-artui-context-trigger>` makes it a
 * context menu: the browser's `contextmenu` event (right click, long press,
 * the context-menu key) on that area opens the popover after it, at the
 * pointer or at the focused element. `<artui-menubar>` (menubar-element.ts)
 * holds several menu buttons as one menubar.
 */
export class ArtuiMenuElement extends ArtuiElement {
  #openMenus = new Set<HTMLElement>();
  #appliedOpen: boolean | null = null;
  /** The menu the next open moves focus into. Only keyboard and script opens set it. */
  #menuToEnter: HTMLElement | null = null;
  /** The next menu entered starts at its last item (ArrowUp on a menubar button). */
  #shouldEnterAtEnd = false;
  /** The trigger a pointer pressed, until its click. */
  #pressedTrigger: Element | null = null;
  #isWindowBlurred = false;
  #windowWidth = 0;
  /** Whether the root trigger has been in view since its menu opened. */
  #hasSeenTrigger = false;
  /** A pointer button or finger is down, so a context menu waits for its release. */
  #isPointerHeld = false;
  /** Whether the last input was a key rather than a pointer press. */
  #isKeyboardInput = false;
  #pendingContextAnchor: Anchor | null = null;
  /** What had focus before the last pointer press, which may have blurred it. */
  #focusBeforePress: HTMLElement | null = null;
  #contextAnchor: Anchor | null = null;
  /** What had focus when the context menu opened, where it goes back to. */
  #contextReturnFocus: HTMLElement | null = null;
  /** The menubar button that is the bar's one Tab stop. */
  #barTabStop: HTMLButtonElement | null = null;
  /** The menubar menu that pointing at its button opened, until that button is clicked. */
  #menuShownByHover: HTMLElement | null = null;

  /** True for `<artui-menubar>`: several menu buttons as one menubar. */
  protected get isBar(): boolean {
    return false;
  }

  protected sync(): void {
    const needsFallback = !hasNativeFocusgroup();
    const { triggers, contextTriggers } = getParts(this);
    for (const trigger of triggers) {
      const menu = getMenuOf(this, trigger);
      if (menu) this.#wire(trigger, menu, needsFallback);
    }
    for (const area of contextTriggers) {
      const group = getGroupOf(this, area);
      if (group) wireGroup(group, needsFallback);
    }
    if (this.isBar) this.#syncBar();
    else this.#applyOpenAttribute();
  }

  protected override validate(): Problem | null {
    return getMisuse(this, this.isBar);
  }

  protected override listen(signal: AbortSignal): void {
    // `toggle` does not bubble, so the host listens in the capture phase.
    this.addEventListener('toggle', (event) => this.#handleToggle(event), { capture: true, signal });
    this.addEventListener('pointerdown', (event) => this.#handlePointerDown(event), { capture: true, signal });
    this.addEventListener('pointerover', (event) => this.#handlePointerOver(event), { signal });
    this.addEventListener('click', (event) => blockDisabledItem(this, event), { capture: true, signal });
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.addEventListener('contextmenu', (event) => this.#handleContextMenu(event), { signal });
    this.addEventListener('keydown', (event) => this.#handleKeyDown(event), { signal });
    this.addEventListener('focusin', (event) => this.#handleFocusIn(event), { signal });
    this.addEventListener('focusout', (event) => this.#handleFocusOut(event), { signal });
    document.addEventListener('focusin', (event) => this.#handleDocumentFocusIn(event), { signal });
    window.addEventListener('pointerup', () => this.#handlePointerRelease(), { capture: true, signal });
    window.addEventListener('pointercancel', () => this.#handlePointerRelease(), { capture: true, signal });
    window.addEventListener('scroll', (event) => this.#handleScroll(event), {
      capture: true,
      passive: true,
      signal,
    });
    this.#windowWidth = window.innerWidth;
    window.addEventListener('resize', () => this.#handleResize(), { passive: true, signal });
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
    wireGroup(group, needsFallback);
  }

  // One Tab stop: the button focus was last on, else the first. The element
  // writes the roles, so the buttons stay plain menu buttons without script.
  #syncBar(): void {
    if (!this.hasAttribute('role')) setAttribute(this, 'role', 'menubar');
    const triggers = getParts(this).rootTriggers;
    const enabled = getBarTriggers(this);
    const stop = this.#barTabStop && enabled.includes(this.#barTabStop) ? this.#barTabStop : (enabled[0] ?? null);
    for (const trigger of triggers) {
      setAttribute(trigger, 'role', 'menuitem');
      setAttribute(trigger, 'tabindex', trigger === stop ? '0' : '-1');
    }
  }

  // Acts only when the attribute changes, so a user who closes a menu the
  // attribute holds open is not overruled before the owner hears about it.
  #applyOpenAttribute(): void {
    const requested = getRequestedOpen(this);
    if (requested === this.#appliedOpen) return;
    const root = getRootMenus(this)[0];
    if (!root) return;

    this.#appliedOpen = requested;
    if (requested === true && !this.#openMenus.has(root)) {
      // Nothing says which input asked for this open, so it enters the menu
      // as a keyboard open does: Escape and the arrow keys work at once.
      // A context menu opens at the corner of its area.
      this.#menuToEnter = root;
      this.#contextAnchor = null;
      this.#contextReturnFocus = getFocusedElement();
      this.#show(root);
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
    if (!isOpen && menu === this.#menuShownByHover) this.#menuShownByHover = null;
    this.update();

    const isRoot = isRootMenu(this, menu);
    if (isOpen) {
      if (isRoot) this.#hasSeenTrigger = isInViewport(trigger);
      this.#place(menu, trigger, isRoot);
      this.#moveFocusIntoOpenMenu(menu, trigger);
    }
    if (isRoot && !this.isBar && getRequestedOpen(this) !== isOpen) {
      this.emit<MenuOpenChangeDetail>('artui-open-change', { open: isOpen });
    }
  }

  #place(menu: HTMLElement, trigger: HTMLElement, isRoot: boolean): void {
    if (isContextTrigger(this, trigger)) placeRootMenu(menu, this.#contextAnchor ?? getCorner(trigger));
    else placeMenu(menu, trigger, isRoot);
  }

  // Focus moves here, not on `command`, which fires before the menu opens.
  // A pointer open leaves focus on the trigger: a press does not focus a
  // button in every browser, and the arrow keys must still work from it.
  #moveFocusIntoOpenMenu(menu: HTMLElement, trigger: HTMLElement): void {
    const shouldEnter = this.#menuToEnter === menu;
    const isAtEnd = this.#shouldEnterAtEnd;
    this.#menuToEnter = null;
    this.#shouldEnterAtEnd = false;
    if (shouldEnter) getEdgeItem(menu, isAtEnd)?.focus();
    else trigger.focus();
  }

  #handlePointerDown(event: PointerEvent): void {
    this.#pressedTrigger = (event.target as Element).closest(TRIGGER);
    this.#menuToEnter = null;
    this.#isPointerHeld = true;
    this.#isKeyboardInput = false;
    this.#focusBeforePress = getFocusedElement();
  }

  // WebKit and Firefox light-dismiss a popover that opened during the press
  // when the button comes up outside it, and on macOS `contextmenu` comes
  // with the press. A context menu asked for then opens on the release.
  #handlePointerRelease(): void {
    this.#isPointerHeld = false;
    const anchor = this.#pendingContextAnchor;
    this.#pendingContextAnchor = null;
    const menu = getRootMenus(this)[0];
    if (anchor && menu) this.#openContextMenu(menu, anchor, this.#takeFocusBeforePress());
  }

  // With a menubar menu open, pointing at another menubar button switches to
  // its menu, as in a desktop menubar. Focus follows the pointer there and
  // focusing the button does the switch.
  #handlePointerOver(event: PointerEvent): void {
    if (!this.isBar || event.pointerType !== 'mouse') return;
    const trigger = (event.target as Element).closest<HTMLButtonElement>(TRIGGER);
    if (!trigger || !getBarTriggers(this).includes(trigger) || document.activeElement === trigger) return;
    if (!this.#hasOtherOpenRoot(trigger)) return;
    this.#menuShownByHover = getMenuOf(this, trigger);
    trigger.focus({ focusVisible: false } as FocusOptions);
  }

  #handleClick(event: MouseEvent): void {
    const button = (event.target as Element).closest('button');
    if (!button || !this.contains(button)) return;
    if (button.matches(TRIGGER)) {
      this.#noteTriggerClick(button, event);
      return;
    }
    const menu = getMenuContaining(this, button);
    const root = menu && getRootMenuOf(this, menu);
    if (root) this.#closeAndReturnFocus(root);
  }

  // Enter and Space on a button, and the element's own `click()`, arrive here
  // as clicks without a pointer press first. Those opens enter the menu.
  #noteTriggerClick(trigger: HTMLButtonElement, event: MouseEvent): void {
    const isPointer = trigger === this.#pressedTrigger;
    this.#pressedTrigger = null;
    const menu = getMenuOf(this, trigger);
    // The pointer already opened this menu on its way to the click, which
    // must not close it again.
    if (menu && menu === this.#menuShownByHover && this.#openMenus.has(menu)) {
      this.#menuShownByHover = null;
      event.preventDefault();
      return;
    }
    if (!menu || isPointer || event.defaultPrevented) return;
    // On a menubar button Enter and Space enter a shown menu instead of
    // closing it, as the APG menubar asks.
    if (this.isBar && this.#openMenus.has(menu) && getParts(this).rootTriggers.includes(trigger)) {
      event.preventDefault();
      getEdgeItem(menu, false)?.focus();
      return;
    }
    if (this.#openMenus.has(menu)) return;
    this.#menuToEnter = menu;
  }

  // Right click, long press and the context-menu key all arrive here. The
  // browser's own menu stays on Shift with a pointer, and inside the menus.
  #handleContextMenu(event: MouseEvent): void {
    const target = event.target as Element;
    const area = getContextTriggerContaining(this, target);
    const menu = area && getMenuOf(this, area);
    if (!area || !menu || isInPopover(area, target)) return;
    const isKeyboard = this.#isKeyboardInput;
    if (event.shiftKey && !isKeyboard) return;

    event.preventDefault();
    const focused = getFocusedElement();
    if (isKeyboard) {
      this.#openContextMenu(menu, toAnchor((focused ?? area).getBoundingClientRect()));
      return;
    }
    const anchor = toAnchor({ top: event.clientY, bottom: event.clientY, left: event.clientX, right: event.clientX });
    if (this.#isPointerHeld) this.#pendingContextAnchor = anchor;
    else this.#openContextMenu(menu, anchor, this.#takeFocusBeforePress());
  }

  // Read once, so a `contextmenu` with no press before it, as from script,
  // uses the focus of that moment.
  #takeFocusBeforePress(): HTMLElement | null {
    const focused = this.#focusBeforePress ?? getFocusedElement();
    this.#focusBeforePress = null;
    return focused;
  }

  // Hidden first, so a second right click moves an open menu. The toggle
  // event that follows places the menu and focuses its first item. A press
  // can blur the focused element before `contextmenu` (WebKit always does),
  // so a pointer open returns focus to what had it before the press.
  #openContextMenu(menu: HTMLElement, anchor: Anchor, returnFocus = getFocusedElement()): void {
    if (!returnFocus || !menu.contains(returnFocus)) this.#contextReturnFocus = returnFocus;
    this.#contextAnchor = anchor;
    this.#close(menu);
    this.#menuToEnter = menu;
    this.#show(menu);
  }

  #handleKeyDown(event: KeyboardEvent): void {
    this.#pressedTrigger = null;
    this.#shouldEnterAtEnd = false;
    this.#isKeyboardInput = true;
    const target = event.target as HTMLElement;
    const menu = getMenuContaining(this, target);
    if (menu) {
      this.#handleMenuKey(event, target, menu);
      return;
    }
    if (!getParts(this).rootTriggers.includes(target as HTMLButtonElement)) return;
    if (this.isBar) this.#handleBarKey(event, target as HTMLButtonElement);
    else this.#handleTriggerKey(event, target);
  }

  // Enter and Space stay native: the invoker toggles the menu.
  #handleTriggerKey(event: KeyboardEvent, trigger: HTMLElement): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    this.#enter(trigger);
  }

  // On a menubar button: Down and Up enter its menu at the first or last item;
  // Left, Right, Home, End and typeahead move along the bar.
  #handleBarKey(event: KeyboardEvent, trigger: HTMLButtonElement): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.#enter(trigger, event.key === 'ArrowUp');
      return;
    }
    // A shown menu comes next in the Tab order; Tab must leave the bar.
    if (event.key === 'Tab') {
      this.#closeAll();
      return;
    }
    const next = getNavigationTarget(getBarTriggers(this), trigger, event, getBarOptions(this));
    if (!next || next === trigger) return;
    event.preventDefault();
    next.focus();
  }

  #handleMenuKey(event: KeyboardEvent, target: HTMLElement, menu: HTMLElement): void {
    const isRoot = isRootMenu(this, menu);
    switch (event.key) {
      case 'Escape':
        // Cancelling the keydown stops the browser's own close request, which
        // would close a second level or skip the focus return.
        event.preventDefault();
        this.#closeAndReturnFocus(menu);
        return;
      case 'ArrowLeft':
        if (!isRoot) {
          event.preventDefault();
          this.#closeAndReturnFocus(menu);
        } else if (this.isBar) {
          this.#moveAlongBar(event, menu);
        }
        return;
      case 'ArrowRight':
        if (getMenuOf(this, target) && !isDisabled(target)) {
          event.preventDefault();
          this.#enter(target);
        } else if (this.isBar) {
          this.#moveAlongBar(event, menu);
        }
        return;
      case 'Tab': {
        // Focus goes back to the trigger first, so Tab moves on from there
        // instead of from inside a hidden menu.
        const root = getRootMenuOf(this, menu);
        if (root) this.#closeAndReturnFocus(root);
        return;
      }
      default:
        moveFocus(event, target, menu);
    }
  }

  // Left and Right inside a menubar menu land on the next menubar button with
  // its menu shown, as the APG recommends; focusing it does the switch.
  #moveAlongBar(event: KeyboardEvent, menu: HTMLElement): void {
    const root = getRootMenuOf(this, menu);
    const trigger = root && getTriggerOf(this, root);
    if (!(trigger instanceof HTMLButtonElement)) return;
    const next = getNavigationTarget(getBarTriggers(this), trigger, event, getBarOptions(this));
    if (!next) return;
    event.preventDefault();
    next.focus();
  }

  // Opening through a click keeps the native invoker as the one open path, so
  // the next click on the trigger closes the menu instead of reopening it.
  #enter(trigger: HTMLElement, isAtEnd = false): void {
    const menu = getMenuOf(this, trigger);
    if (!menu) return;
    if (this.#openMenus.has(menu)) {
      getEdgeItem(menu, isAtEnd)?.focus();
      return;
    }
    this.#shouldEnterAtEnd = isAtEnd;
    trigger.click();
  }

  #handleFocusIn(event: FocusEvent): void {
    const target = event.target as Element;
    if (this.isBar && getParts(this).rootTriggers.includes(target as HTMLButtonElement)) {
      this.#handleBarFocus(target as HTMLButtonElement);
      return;
    }
    // Focus on a submenu trigger previews its submenu; focus stays on the trigger.
    const menu = getSubmenuOf(this, target);
    if (!menu || isDisabled(target) || this.#isWindowBlurred) return;
    // A pointer press is followed by its click, and the invoker toggles the
    // submenu then. Previewing first would let that click close it again.
    if (target === this.#pressedTrigger) return;
    this.#show(menu);
  }

  // The focused button becomes the Tab stop. While another menubar menu is
  // open, focus switches to this button's menu, shown with focus staying here.
  #handleBarFocus(trigger: HTMLButtonElement): void {
    this.#barTabStop = trigger;
    this.#syncBar();
    if (trigger === this.#pressedTrigger || this.#isWindowBlurred || !this.#hasOtherOpenRoot(trigger)) return;
    const menu = getMenuOf(this, trigger);
    for (const root of getRootMenus(this)) {
      if (root !== menu) this.#close(root);
    }
    if (menu && !isDisabled(trigger)) this.#show(menu);
  }

  #hasOtherOpenRoot(trigger: HTMLButtonElement): boolean {
    const menu = getMenuOf(this, trigger);
    return getRootMenus(this).some((root) => root !== menu && this.#openMenus.has(root));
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
  // A context menu belongs to a point on the page, so it closes at once.
  #handleScroll(event: Event): void {
    if (this.#openMenus.size === 0 || this.contains(event.target as Node)) return;
    const root = getRootMenus(this).find((menu) => this.#openMenus.has(menu));
    const trigger = root ? getTriggerOf(this, root) : getParts(this).rootTriggers[0];
    if (!trigger) return;
    if (isContextTrigger(this, trigger)) {
      this.#closeAll();
      return;
    }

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
    for (const menu of getParts(this).menus) {
      const trigger = getTriggerOf(this, menu);
      if (trigger && this.#openMenus.has(menu)) this.#place(menu, trigger, isRootMenu(this, menu));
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

  // Only a change in width moves the trigger away from its menu. The height alone changes
  // all the time on a phone, as the address bar hides or the keyboard opens: the menu stays,
  // and takes the room there is now.
  #handleResize(): void {
    if (window.innerWidth === this.#windowWidth) {
      this.#placeOpenMenus();
      return;
    }
    this.#windowWidth = window.innerWidth;
    this.#closeAll();
  }

  #closeAll(): void {
    if (this.#openMenus.size === 0) return;
    for (const root of getRootMenus(this)) this.#close(root);
  }

  #closeAndReturnFocus(menu: HTMLElement): void {
    // HTML returns focus only for the outermost popover, so every level does it
    // itself, before hiding, while focus is still inside the menu.
    this.#getReturnTarget(menu)?.focus();
    this.#close(menu);
  }

  // A context menu returns focus to what had it when it opened, which may be
  // anything in the area, not the area itself.
  #getReturnTarget(menu: HTMLElement): HTMLElement | null {
    const trigger = getTriggerOf(this, menu);
    if (!trigger || !isContextTrigger(this, trigger)) return trigger;
    return this.#contextReturnFocus?.isConnected ? this.#contextReturnFocus : null;
  }

  // The `toggle` event follows a task later, so the open state is recorded
  // here too: a key pressed in between must see the menu as it is. Only a
  // button is passed as the source: a context area as the source would keep
  // a click inside it from closing the menu.
  #show(menu: HTMLElement): void {
    if (this.#openMenus.has(menu)) return;
    const trigger = getTriggerOf(this, menu);
    const source = trigger instanceof HTMLButtonElement ? trigger : undefined;
    (menu as PopoverWithSource).showPopover({ source });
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
  /** Every `<button commandfor>` of this host, submenu triggers included. */
  triggers: HTMLButtonElement[];
  /** Triggers that are not inside a menu. Exactly one is valid in a menu, one or more in a menubar. */
  rootTriggers: HTMLButtonElement[];
  /** Direct children with `data-artui-context-trigger`. One is valid, in place of a root trigger. */
  contextTriggers: HTMLElement[];
  /** The popovers the triggers and context areas open. */
  menus: HTMLElement[];
}

function getParts(host: HTMLElement): MenuParts {
  const triggers = [...host.querySelectorAll<HTMLButtonElement>(TRIGGER)].filter((trigger) => isOwn(host, trigger));
  const contextTriggers = [...host.querySelectorAll<HTMLElement>(`:scope > ${CONTEXT_TRIGGER}`)];
  const menus = [...triggers, ...contextTriggers]
    .map((trigger) => getMenuOf(host, trigger))
    .filter((menu): menu is HTMLElement => menu !== null);
  // Decided by position, not by what resolves: a submenu trigger stays one
  // even while the root trigger's commandfor is wrong.
  const rootTriggers = triggers.filter((trigger) => {
    const popover = trigger.parentElement?.closest('[popover]');
    return !popover || !host.contains(popover);
  });
  return { triggers, rootTriggers, contextTriggers, menus };
}

// A menu inside a context area, such as a row's own menu button, belongs to
// its own host and is left alone.
function isOwn(host: HTMLElement, element: Element): boolean {
  return element.parentElement?.closest(HOSTS) === host;
}

function isContextTrigger(host: HTMLElement, element: Element): boolean {
  return element.parentElement === host && element.matches(CONTEXT_TRIGGER);
}

/** The popover inside `host` that `trigger` opens, or null. A context area opens the popover right after it. */
function getMenuOf(host: HTMLElement, trigger: Element): HTMLElement | null {
  if (isContextTrigger(host, trigger)) {
    const next = trigger.nextElementSibling;
    return next instanceof HTMLElement && next.hasAttribute('popover') ? next : null;
  }
  const id = trigger.getAttribute('commandfor');
  if (!id) return null;
  const target = (host.getRootNode() as Document | ShadowRoot).getElementById(id);
  return target instanceof HTMLElement && host.contains(target) && isOwn(host, target) && target.hasAttribute('popover')
    ? target
    : null;
}

/** The submenu `element` opens when it is a submenu trigger, or null. */
function getSubmenuOf(host: HTMLElement, element: Element): HTMLElement | null {
  if (!element.matches(TRIGGER) || !getMenuContaining(host, element)) return null;
  return getMenuOf(host, element);
}

/** The button or context area that opens `menu`, or null. */
function getTriggerOf(host: HTMLElement, menu: HTMLElement): HTMLElement | null {
  const { triggers, contextTriggers } = getParts(host);
  return [...triggers, ...contextTriggers].find((trigger) => getMenuOf(host, trigger) === menu) ?? null;
}

/** The menus opened from outside any menu: by the root trigger, the context area or each menubar button. */
function getRootMenus(host: HTMLElement): HTMLElement[] {
  const { rootTriggers, contextTriggers } = getParts(host);
  return [...rootTriggers, ...contextTriggers]
    .map((trigger) => getMenuOf(host, trigger))
    .filter((menu): menu is HTMLElement => menu !== null);
}

function isRootMenu(host: HTMLElement, menu: HTMLElement): boolean {
  return getRootMenus(host).includes(menu);
}

/** The top-level menu `menu` is in, or is. */
function getRootMenuOf(host: HTMLElement, menu: HTMLElement): HTMLElement | null {
  const roots = getRootMenus(host);
  let current: HTMLElement | null = menu;
  while (current && !roots.includes(current)) {
    current = current.parentElement ? getMenuContaining(host, current.parentElement) : null;
  }
  return current;
}

/** The innermost menu `element` sits in (or is), or null. */
function getMenuContaining(host: HTMLElement, element: Element): HTMLElement | null {
  const popover = element.closest<HTMLElement>('[popover]');
  return popover && getParts(host).menus.includes(popover) ? popover : null;
}

function getContextTriggerContaining(host: HTMLElement, element: Element): HTMLElement | null {
  return getParts(host).contextTriggers.find((area) => area.contains(element)) ?? null;
}

// A popover inside the area, such as the menu of a row's menu button, keeps
// the browser's own context menu.
function isInPopover(area: HTMLElement, element: Element): boolean {
  const popover = element.closest('[popover]');
  return popover !== null && area.contains(popover);
}

/** The focusgroup element inside a menu popover that holds its items. */
function getGroup(menu: HTMLElement): HTMLElement | null {
  return menu.querySelector<HTMLElement>(`:scope > ${MENU_GROUP}`);
}

function getGroupOf(host: HTMLElement, trigger: Element): HTMLElement | null {
  const menu = getMenuOf(host, trigger);
  return menu ? getGroup(menu) : null;
}

// Screen readers would count a separator as one of the items.
function wireGroup(group: HTMLElement, needsFallback: boolean): void {
  for (const separator of group.querySelectorAll(':scope > hr')) setAttribute(separator, 'aria-hidden', 'true');
  if (needsFallback) wireFocusgroupFallback(group);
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

function getEdgeItem(menu: HTMLElement, isAtEnd: boolean): HTMLButtonElement | undefined {
  const items = getItems(menu);
  return isAtEnd ? items.at(-1) : items[0];
}

/** The menubar buttons focus can move to, in order. */
function getBarTriggers(host: HTMLElement): HTMLButtonElement[] {
  return getParts(host).rootTriggers.filter((trigger) => !isDisabled(trigger));
}

function getBarOptions(host: HTMLElement): { orientation: 'horizontal'; isRtl: boolean } {
  return { orientation: 'horizontal', isRtl: host.matches(':dir(rtl)') };
}

function getFocusedElement(): HTMLElement | null {
  const focused = document.activeElement;
  return focused instanceof HTMLElement && focused !== document.body ? focused : null;
}

/** A box of no width, so a context menu is not stretched to what it opens at. */
function toAnchor({ top, bottom, left, right }: Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right'>): Anchor {
  return { top, bottom, left, right, width: 0 };
}

function getCorner(element: HTMLElement): Anchor {
  const { top, left } = element.getBoundingClientRect();
  return toAnchor({ top, bottom: top, left, right: left });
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

// Below the anchor, unless the menu does not fit there and there is more
// room above. Too tall for the side it gets, it scrolls. Without room on the
// right, its end lines up with the anchor's end. A context menu's anchor is
// the pointer, a box of no size, so the menu opens at the pointer.
function placeRootMenu(menu: HTMLElement, trigger: Anchor): void {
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

function getMisuse(host: HTMLElement, isBar: boolean): Problem | null {
  const { triggers, rootTriggers, contextTriggers, menus } = getParts(host);
  const structureProblem = isBar
    ? getBarStructureMisuse(host, rootTriggers, contextTriggers)
    : getMenuStructureMisuse(rootTriggers, contextTriggers);
  if (structureProblem) return structureProblem;

  const triggerProblem = [
    ...triggers.map((trigger) => getTriggerMisuse(host, trigger, rootTriggers.includes(trigger))),
    ...contextTriggers.map((area) => getContextTriggerMisuse(host, area)),
  ].find((problem) => problem !== null);
  if (triggerProblem) return triggerProblem;

  const orphan = [...host.querySelectorAll<HTMLElement>('[popover]')].find(
    (menu) => isOwn(host, menu) && !menus.includes(menu),
  );
  if (orphan) {
    return {
      wcag: WCAG_KEYBOARD,
      message:
        'A popover has no trigger, so it can never open. Put a <button commandfor="its-id" command="toggle-popover"> right before it.',
    };
  }

  const menuProblem = menus.map(getMenuMisuse).find((problem) => problem !== null);
  if (menuProblem) return menuProblem;
  if (isBar) return getNameProblem(host, { subject: 'The menubar' });
  const contextGroup = contextTriggers[0] && getGroupOf(host, contextTriggers[0]);
  return contextGroup ? getNameProblem(contextGroup, { subject: 'The context menu' }) : null;
}

function getMenuStructureMisuse(rootTriggers: HTMLButtonElement[], contextTriggers: HTMLElement[]): Problem | null {
  if (rootTriggers.length === 0 && contextTriggers.length === 0) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'It needs a trigger: a <button commandfor="menu-id" command="toggle-popover"> before the menu it opens.',
    };
  }
  if (rootTriggers.length > 1) {
    return { message: 'It has more than one trigger. Give each menu its own <artui-menu>.' };
  }
  if (rootTriggers.length > 0 && contextTriggers.length > 0) {
    return {
      message:
        'It has both a trigger button and a [data-artui-context-trigger] area. Give the context menu its own <artui-menu>.',
    };
  }
  if (contextTriggers.length > 1) {
    return {
      message: 'It has more than one [data-artui-context-trigger] area. Give each context menu its own <artui-menu>.',
    };
  }
  return null;
}

// Menu items are buttons, so links can only sit in the bar itself. A row of
// links is site navigation: a menubar would take it out of the Tab order and
// announce it as an application menu.
function getBarStructureMisuse(
  host: HTMLElement,
  rootTriggers: HTMLButtonElement[],
  contextTriggers: HTMLElement[],
): Problem | null {
  if (rootTriggers.length === 0 && host.querySelector(':scope > a[href]')) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'A menubar is for application commands such as File and Edit. For a row of site links, use <artui-nav>.',
    };
  }
  if (rootTriggers.length === 0) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'It needs menus: for each one a <button commandfor="menu-id" command="toggle-popover"> and, right after it, the popover it opens.',
    };
  }
  if (contextTriggers.length > 0) {
    return {
      message:
        'A menubar opens its menus from its buttons. Put the [data-artui-context-trigger] area in its own <artui-menu>.',
    };
  }
  return null;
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
      message: `commandfor="${id}" does not point at a popover inside this <${host.localName}>. Give the menu id="${id}" and the popover attribute.`,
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

// The keyboard reaches a context menu through the context-menu key, which
// acts on the focused element: something in the area has to take focus.
function getContextTriggerMisuse(host: HTMLElement, area: HTMLElement): Problem | null {
  if (!getMenuOf(host, area)) {
    return {
      wcag: WCAG_KEYBOARD,
      message: 'Put the context menu popover right after the [data-artui-context-trigger] area that opens it.',
    };
  }
  if (!area.matches(TABBABLE) && !area.querySelector(TABBABLE)) {
    return {
      wcag: WCAG_KEYBOARD,
      message:
        'Nothing in the [data-artui-context-trigger] area can take focus, so keyboard users cannot open its menu. Put the buttons, links or fields it acts on inside it.',
    };
  }
  return null;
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
