import { getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { isAttributeOn, setAttribute } from '../../lib/dom';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './toggle-element';
import { PRESSED_CHANGE_EVENT } from './toggle-element';

import type { Problem } from '../../lib/dev-report';
import type { PressedChangeDetail } from './toggle-element';

/** Fired on the group after a press changed which toggles are pressed. */
export const VALUE_CHANGE_EVENT = 'artui-value-change';

export interface ValueChangeDetail {
  /** The `value` of every pressed toggle, in document order. */
  value: string[];
}

const TYPES = ['single', 'multiple'];

/**
 * `<artui-toggle-group type="single" | "multiple" aria-label>` around
 * `<artui-toggle value>` elements: a named group of toggle buttons. With
 * `type="single"` at most one is pressed: pressing one releases the others,
 * and pressing the pressed one keeps it pressed. With `type="multiple"`
 * (the default) each toggles on its own.
 *
 * The buttons keep aria-pressed and stay separate tab stops: a group of
 * toggles is not a toolbar (a toolbar acts on something else, such as an
 * editor). After a press changed the pressed set, the group fires
 * `artui-value-change` with `detail.value`, the values of the pressed
 * toggles. With `controlled` the group leaves every toggle to the app.
 */
export class ArtuiToggleGroupElement extends ArtuiElement {
  protected sync(): void {
    if (!this.hasAttribute('role')) setAttribute(this, 'role', 'group');
  }

  protected override validate(): Problem | null {
    const nameProblem = getNameProblem(this, { subject: 'The toggle group' });
    if (nameProblem) return { ...nameProblem, wcag: WCAG_INFO_AND_RELATIONSHIPS };

    const type = this.getAttribute('type');
    if (type !== null && !TYPES.includes(type)) {
      return { message: `type="${type}" is not a group type. Use "single" (one pressed at most) or "multiple".` };
    }

    const toggles = this.#getToggles();
    if (toggles.some((toggle) => !toggle.getAttribute('value'))) {
      return {
        message: 'Every <artui-toggle> in a group needs a value, such as value="left": the group reports the pressed ones by value.',
      };
    }
    const pressedCount = toggles.filter((toggle) => isAttributeOn(toggle, 'pressed')).length;
    if (this.#isSingle() && pressedCount > 1) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `${pressedCount} toggles are pressed in a type="single" group. Press one at most.`,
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
    const toggle = event.target;
    if (isAttributeOn(this, 'controlled') || !(toggle instanceof HTMLElement) || !this.#getToggles().includes(toggle)) {
      return;
    }
    if (this.#isSingle() && !event.detail.pressed) {
      event.preventDefault();
      return;
    }

    // The toggle applies its new state after this event, and any listener
    // after this one may still cancel it: act once it has.
    const before = this.#getValue();
    queueMicrotask(() => {
      if (this.#isSingle() && isAttributeOn(toggle, 'pressed')) {
        for (const other of this.#getToggles()) if (other !== toggle) setAttribute(other, 'pressed', false);
      }
      const value = this.#getValue();
      if (value.join('\n') !== before.join('\n')) this.emit<ValueChangeDetail>(VALUE_CHANGE_EVENT, { value });
    });
  }

  #isSingle(): boolean {
    return this.getAttribute('type') === 'single';
  }

  #getToggles(): HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>('artui-toggle')].filter(
      (toggle) => toggle.closest('artui-toggle-group') === this,
    );
  }

  #getValue(): string[] {
    return this.#getToggles()
      .filter((toggle) => isAttributeOn(toggle, 'pressed'))
      .map((toggle) => toggle.getAttribute('value') ?? '');
  }
}

defineElement('artui-toggle-group', ArtuiToggleGroupElement);
