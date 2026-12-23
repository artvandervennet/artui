import { getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { isAttributeOn, setAttribute } from '../../lib/dom';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './button-element';
import { PRESSED_CHANGE_EVENT } from './button-element';

import type { Problem } from '../../lib/dev-report';
import type { PressedChangeDetail } from './button-element';

/** Fired on the group after a press changed which buttons are pressed. */
export const VALUE_CHANGE_EVENT = 'artui-value-change';

export interface ValueChangeDetail {
  /** The `value` of every pressed button, in document order. */
  value: string[];
}

const TYPES = ['single', 'multiple'];

/**
 * `<artui-button-group type="single" | "multiple" aria-label>` around
 * `<artui-button value>` toggle buttons: a named group of them. With
 * `type="single"` at most one is pressed: pressing one releases the others,
 * and pressing the pressed one keeps it pressed. With `type="multiple"`
 * (the default) each toggles on its own.
 *
 * The buttons keep aria-pressed and stay separate tab stops. After a press changed the pressed set, the group fires
 * `artui-value-change` with `detail.value`, the values of the pressed
 * buttons. With `controlled` the group leaves every button to the app.
 */
export class ArtuiButtonGroupElement extends ArtuiElement {
  protected sync(): void {
    if (!this.hasAttribute('role')) setAttribute(this, 'role', 'group');
  }

  protected override validate(): Problem | null {
    const nameProblem = getNameProblem(this, { subject: 'The button group' });
    if (nameProblem) return { ...nameProblem, wcag: WCAG_INFO_AND_RELATIONSHIPS };

    const type = this.getAttribute('type');
    if (type !== null && !TYPES.includes(type)) {
      return { message: `type="${type}" is not a group type. Use "single" (one pressed at most) or "multiple".` };
    }

    const hosts = this.#getHosts();
    if (hosts.some((host) => !isToggle(host))) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message:
          'Every button in a <artui-button-group> is a toggle button: write aria-pressed="false" on its <button>, or "true" on the pressed one.',
      };
    }
    if (hosts.some((host) => !host.getAttribute('value'))) {
      return {
        message: 'Every <artui-button> in a group needs a value, such as value="left": the group reports the pressed ones by value.',
      };
    }
    const pressedCount = hosts.filter((host) => isAttributeOn(host, 'pressed')).length;
    if (this.#isSingle() && pressedCount > 1) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `${pressedCount} buttons are pressed in a type="single" group. Press one at most.`,
      };
    }
    return null;
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener(PRESSED_CHANGE_EVENT, (event) => this.#handlePressedChange(event as CustomEvent<PressedChangeDetail>), {
      signal,
    });
  }

  #handlePressedChange(event: CustomEvent<PressedChangeDetail>): void {
    const pressedHost = event.target;
    if (isAttributeOn(this, 'controlled') || !(pressedHost instanceof HTMLElement) || !this.#getHosts().includes(pressedHost)) {
      return;
    }
    if (this.#isSingle() && !event.detail.pressed) {
      event.preventDefault();
      return;
    }

    // The button applies its new state after this event, and any listener
    // after this one may still cancel it: act once it has.
    const before = this.#getValue();
    queueMicrotask(() => {
      if (this.#isSingle() && isAttributeOn(pressedHost, 'pressed')) {
        for (const other of this.#getHosts()) if (other !== pressedHost) setAttribute(other, 'pressed', false);
      }
      const value = this.#getValue();
      if (value.join('\n') !== before.join('\n')) this.emit<ValueChangeDetail>(VALUE_CHANGE_EVENT, { value });
    });
  }

  #isSingle(): boolean {
    return this.getAttribute('type') === 'single';
  }

  #getHosts(): HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>('artui-button')].filter(
      (host) => host.closest('artui-button-group') === this,
    );
  }

  #getValue(): string[] {
    return this.#getHosts()
      .filter((host) => isAttributeOn(host, 'pressed'))
      .map((host) => host.getAttribute('value') ?? '');
  }
}

defineElement('artui-button-group', ArtuiButtonGroupElement);

// The same rule <artui-button> follows.
function isToggle(host: HTMLElement): boolean {
  return host.hasAttribute('pressed') || Boolean(host.querySelector(':scope > button')?.hasAttribute('aria-pressed'));
}
