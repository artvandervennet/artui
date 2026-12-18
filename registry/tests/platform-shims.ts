/**
 * jsdom lacks <dialog> methods, close requests, popover and invoker commands.
 * These shims give the tests the platform behaviour the elements build on, so
 * no element carries test-only code. Call `installPlatformShims()` in
 * `beforeEach`.
 */

type ToggleState = 'open' | 'closed';

function dispatchToggle(target: HTMLElement, oldState: ToggleState, newState: ToggleState): void {
  const event = new Event('toggle');
  Object.assign(event, { oldState, newState });
  target.dispatchEvent(event);
}

function installDialogShim(): void {
  const proto = HTMLDialogElement.prototype;
  proto.show = function show(this: HTMLDialogElement): void {
    this.setAttribute('open', '');
  };
  proto.showModal = function showModal(this: HTMLDialogElement): void {
    if (this.hasAttribute('open')) return;
    this.setAttribute('open', '');
    dispatchToggle(this, 'closed', 'open');
  };
  proto.close = function close(this: HTMLDialogElement, returnValue?: string): void {
    if (!this.hasAttribute('open')) return;
    if (returnValue !== undefined) this.returnValue = returnValue;
    this.removeAttribute('open');
    dispatchToggle(this, 'open', 'closed');
    this.dispatchEvent(new Event('close'));
  };
}

/** Stands in for `:popover-open`, which jsdom cannot match. Elements must track open state from `toggle` events, not from this attribute. */
export const POPOVER_OPEN = 'data-shim-popover-open';

/** Open popovers, oldest first, so a close request can hide the newest. */
const openPopovers: HTMLElement[] = [];

function installPopoverShim(): void {
  const proto = HTMLElement.prototype as HTMLElement & Record<string, unknown>;
  proto.showPopover = function showPopover(this: HTMLElement): void {
    if (this.hasAttribute(POPOVER_OPEN)) return;
    this.setAttribute(POPOVER_OPEN, '');
    openPopovers.push(this);
    dispatchToggle(this, 'closed', 'open');
  };
  proto.hidePopover = function hidePopover(this: HTMLElement): void {
    if (!this.hasAttribute(POPOVER_OPEN)) return;
    this.removeAttribute(POPOVER_OPEN);
    const index = openPopovers.lastIndexOf(this);
    if (index !== -1) openPopovers.splice(index, 1);
    dispatchToggle(this, 'open', 'closed');
  };
  proto.togglePopover = function togglePopover(this: HTMLElement): boolean {
    const willOpen = !this.hasAttribute(POPOVER_OPEN);
    if (willOpen) this.showPopover();
    else this.hidePopover();
    return willOpen;
  };
}

const POPOVER_STYLE_ID = 'artui-shim-popover-open';

// jsdom hides every popover, because it never matches `:popover-open`. This
// shows the ones the shim opened, as a browser would. jsdom applies document
// styles inside shadow roots too, so it reaches popovers there as well.
function installPopoverStyle(): void {
  if (document.getElementById(POPOVER_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = POPOVER_STYLE_ID;
  style.textContent = `[popover][${POPOVER_OPEN}] { display: block !important; }`;
  document.head.append(style);
}

function runCommand(target: HTMLElement, command: string): void {
  if (command === 'show-modal') (target as HTMLDialogElement).showModal();
  else if (command === 'close') (target as HTMLDialogElement).close();
  else if (command === 'toggle-popover') target.togglePopover();
  else if (command === 'show-popover') target.showPopover();
  else if (command === 'hide-popover') target.hidePopover();
}

function handleInvokerClick(event: MouseEvent): void {
  // At the document a click inside a shadow root targets its host; the path still starts at the button.
  const origin = event.composedPath()[0];
  const button = origin instanceof Element ? origin.closest('button') : null;
  if (!button || button.disabled || event.defaultPrevented) return;

  const popoverTarget = button.getAttribute('popovertarget');
  const commandFor = button.getAttribute('commandfor');
  const command = button.getAttribute('command');
  // As in a browser, the id resolves in the button's own tree.
  const root = button.getRootNode() as Document | ShadowRoot;
  const target = root.getElementById(popoverTarget ?? commandFor ?? '');
  if (!target) return;

  if (popoverTarget !== null) {
    target.togglePopover();
    return;
  }
  if (command === null) return;
  const commandEvent = new Event('command', { cancelable: true });
  Object.assign(commandEvent, { command, source: button });
  if (target.dispatchEvent(commandEvent)) runCommand(target, command);
}

// Escape is a close request: unless a keydown handler cancels it, the
// browser hides the newest open auto popover. Manual popovers stay open.
function handleCloseRequest(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || event.defaultPrevented) return;
  const newest = openPopovers
    .filter((popover) => popover.isConnected && popover.getAttribute('popover') !== 'manual')
    .at(-1);
  newest?.hidePopover();
}

let isInstalled = false;

export function installPlatformShims(): void {
  // Outside the guard: a test that empties <head> would take the style with it.
  installPopoverStyle();
  if (isInstalled) return;
  isInstalled = true;
  installDialogShim();
  installPopoverShim();
  document.addEventListener('click', handleInvokerClick);
  document.addEventListener('keydown', handleCloseRequest);
}

/**
 * jsdom has no close requests. This is what the browser does when Escape is
 * pressed in a modal dialog: `cancel`, then close.
 */
export function pressEscape(dialog: HTMLDialogElement): void {
  dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
  dialog.close();
}
