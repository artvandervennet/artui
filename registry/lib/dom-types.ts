/**
 * DOM types that TypeScript's `lib.dom` only gained after 5.9. These files are
 * type-checked in the consumer's project, often on TypeScript 5.9, so the
 * components use these instead of the newer globals.
 */

/** The event a `<button commandfor command>` fires on the element it controls. */
export interface CommandEvent extends Event {
  readonly command: string;
  readonly source: Element | null;
}

/** A popover whose `showPopover()` takes `source`, the element that opened it. */
export interface PopoverWithSource {
  showPopover(options?: { source?: HTMLElement }): void;
}
