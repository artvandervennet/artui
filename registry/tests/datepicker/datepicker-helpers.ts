/** Lookups into the calendar `<artui-datepicker>` renders in its shadow root. */

import { withinShadow } from '../helpers';

export function getShadow(host: HTMLElement): ShadowRoot {
  return host.shadowRoot as ShadowRoot;
}

export function getTrigger(host: HTMLElement): HTMLButtonElement {
  return getShadow(host).querySelector('[part="trigger"]') as HTMLButtonElement;
}

export function getDialog(host: HTMLElement): HTMLDialogElement {
  return getShadow(host).querySelector('dialog') as HTMLDialogElement;
}

export function getHeading(host: HTMLElement): HTMLElement {
  return getShadow(host).querySelector('h2') as HTMLElement;
}

export function getDay(host: HTMLElement, name: string): HTMLElement {
  return withinShadow(host).getByRole('gridcell', { name });
}

/** The live region inside the dialog that announces months and the selection. */
export function getCalendarAnnouncer(host: HTMLElement): HTMLElement {
  return getDialog(host).querySelector('[aria-live]') as HTMLElement;
}

/** The live region next to the slot, outside the dialog, that announces field errors. */
export function getErrorAnnouncer(host: HTMLElement): HTMLElement {
  return getShadow(host).querySelector('slot ~ [aria-live]') as HTMLElement;
}
