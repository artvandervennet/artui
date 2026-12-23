import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './switch.css';

import type { Problem } from '../../lib/dev-report';

/** Names that describe a state rather than what the switch controls. */
const STATE_WORDS = ['on', 'off', 'enabled', 'disabled'];

/**
 * `<artui-switch>` wraps one `<input type="checkbox" role="switch">`, which
 * keeps its label, name, value, `checked`, `required`, `disabled` and form,
 * and works without script.
 *
 *   <label for="alerts">Notifications</label>
 *   <artui-switch><input id="alerts" name="alerts" type="checkbox" role="switch"></artui-switch>
 *
 * The CSS draws the track and thumb from `:checked`, `:disabled` and
 * `:focus-visible`, and with the `state-text` attribute writes "On" or "Off"
 * (or `text-on` / `text-off`) after it, so the state does not rest on colour
 * and position alone. Screen readers skip that text: the switch role already
 * says on or off.
 *
 * The script adds what CSS cannot: while the input has `aria-busy="true"` a
 * click or Space does nothing, so a save in progress cannot be undone halfway,
 * and the input stays focusable. In development it reports wrong markup and
 * warns about a switch in a form with a submit button.
 */
export class ArtuiSwitchElement extends ArtuiElement {
  /** The state and name at the last check, to see a name that follows the state. */
  #seen: { checked: boolean; name: string } | null = null;
  #nameChange: Problem | null = null;

  // State lives on the input and in CSS; there is nothing to keep in step.
  protected sync(): void {}

  protected override validate(): Problem | null {
    const input = this.#getInput();
    reportWarning(this, input ? getFormWarning(input) : null);
    return getMisuse(this) ?? (input ? this.#getNameChange(input) : null);
  }

  protected override listen(signal: AbortSignal): void {
    // Captured on the host, so it runs before the input's own listeners and
    // before anything that listens above it as the click bubbles, as React
    // does: React derives onChange from the click itself.
    this.addEventListener('click', (event) => this.#handleClick(event), { capture: true, signal });
  }

  // Checked whenever something in the host changes, such as a framework
  // re-rendering aria-label after a switch: a name that changed while the
  // state did was written for the state.
  #getNameChange(input: HTMLInputElement): Problem | null {
    const name = getAccessibleName(input, 'label');
    const seen = this.#seen;
    if (seen && seen.checked !== input.checked) {
      this.#nameChange =
        seen.name === name
          ? null
          : {
              wcag: WCAG_NAME_ROLE_VALUE,
              message: `The switch's name changed from "${seen.name}" to "${name}" when it switched. Keep one name that says what it switches: screen readers say "on" or "off" themselves.`,
            };
    }
    this.#seen = { checked: input.checked, name };
    return this.#nameChange;
  }

  #getInput(): HTMLInputElement | null {
    return this.querySelector(':scope > input');
  }

  // A label click reaches the input as a second click, which lands here too.
  #handleClick(event: Event): void {
    const input = this.#getInput();
    if (!input || event.target !== input || input.getAttribute('aria-busy') !== 'true') return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

defineElement('artui-switch', ArtuiSwitchElement);

function getMisuse(host: HTMLElement): Problem | null {
  const inputs = host.querySelectorAll<HTMLInputElement>(':scope > input');
  const input = inputs[0];
  if (!input) return { wcag: WCAG_NAME_ROLE_VALUE, message: 'Put one <input type="checkbox" role="switch"> directly inside <artui-switch>.' };
  if (inputs.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It wraps one switch. Give each <input type="checkbox" role="switch"> its own <artui-switch>.',
    };
  }
  if (input.type !== 'checkbox') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The input has type="${input.type}". A switch is an <input type="checkbox" role="switch">.`,
    };
  }
  return getRoleMisuse(input) ?? getStateMisuse(input) ?? getNameMisuse(host, input);
}

function getRoleMisuse(input: HTMLInputElement): Problem | null {
  const role = input.getAttribute('role');
  if (role === 'switch') return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message:
      role === null
        ? 'The checkbox has no role="switch", so screen readers call it a checkbox. Add role="switch".'
        : `The checkbox has role="${role}". Use role="switch": the browser then reads its checked state as on or off.`,
  };
}

function getStateMisuse(input: HTMLInputElement): Problem | null {
  if (!input.hasAttribute('aria-checked')) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message:
      'Remove aria-checked. The browser reads the state from checked, and an aria-checked that is not kept in step contradicts it.',
  };
}

function getNameMisuse(host: HTMLElement, input: HTMLInputElement): Problem | null {
  const problem = getNameProblem(input, { subject: 'The switch', source: 'label', shouldRejectConflicts: true });
  if (problem) return problem;

  const name = getAccessibleName(input, 'label');
  const stateWords = [...STATE_WORDS, host.getAttribute('text-on'), host.getAttribute('text-off')];
  if (!stateWords.some((word) => word?.trim().toLowerCase() === name.toLowerCase())) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The switch is named "${name}", which is a state, not what it switches. Name what it turns on or off, such as "Notifications": screen readers say "on" or "off" themselves.`,
  };
}

// A warning, not a reported problem: the switch works, but people expect it
// to act at once, and a form only acts when it is submitted.
function getFormWarning(input: HTMLInputElement): Problem | null {
  const form = input.form;
  if (!form || !Array.from(form.elements).some(isSubmitButton)) return null;
  return {
    message:
      'The switch is in a form with a submit button. A switch takes effect at once; for a setting that applies on submit, use a checkbox (leave out role="switch").',
  };
}

function isSubmitButton(control: Element): boolean {
  return (control instanceof HTMLButtonElement || control instanceof HTMLInputElement) && control.type === 'submit';
}
