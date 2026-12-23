import { getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import {
  createElement,
  dispatchInputAndChange,
  getNumberAttribute,
  getTokenList,
  isAttributeOn,
  setAttribute,
  setText,
} from '../../lib/dom';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_KEYBOARD, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './slider.css';

import type { Problem } from '../../lib/dev-report';

/** Detail of the `artui-change` event: every thumb's value, in DOM order. */
export interface SliderChangeDetail {
  value: number[];
}

const START_PROPERTY = '--artui-slider-start';
const END_PROPERTY = '--artui-slider-end';

interface ShadowParts {
  track: HTMLElement;
  rail: HTMLElement;
  minLabel: HTMLElement;
  maxLabel: HTMLElement;
  startValue: HTMLElement;
  endValue: HTMLElement;
}

/**
 * `<artui-slider>` around one `<input type="range">`, or two for a range
 * (then the host is a group and needs its own name).
 *
 * The inputs are ordinary page markup, so the slider works and submits with
 * its form before any script runs, and keyboard and pointer handling stay
 * the browser's. A thumb pushed past the other hands the move over to it, so
 * the first input always holds the lower value. The element exposes the
 * fill as `--artui-slider-start` / `--artui-slider-end` (0–1) on the host,
 * draws the track and the optional value labels in its shadow root and, in
 * development, reports markup that leaves a thumb or the group unnamed.
 *
 * Host attributes: `orientation="vertical"`, `disabled`, `show-values`,
 * `min-label`, `max-label`, `large-step` (PageUp/PageDown jump) and `value`
 * ("40" or "20 80"), which makes the slider controlled: the inputs follow it
 * and snap back to it after each change until it is updated.
 *
 * Events: the inputs' own `input` and `change`, plus a bubbling
 * `artui-change` with `detail.value` (all thumbs, lowest first). Listen to
 * `artui-change` on a controlled slider: by the time the inputs' own events
 * reach other listeners, the inputs are back at the host value.
 */
export class ArtuiSliderElement extends ArtuiElement {
  #parts: ShadowParts | null = null;
  #values: number[] = [];
  #draggedInput: HTMLInputElement | null = null;
  #handover: { from: HTMLInputElement; meetingPoint: number } | null = null;
  #isPointerDriven = false;
  #inputsDisabledByHost = new WeakSet<HTMLInputElement>();

  protected sync(): void {
    const inputs = this.#getInputs();
    if (inputs.length === 0 || inputs.length > 2) return;

    setAttribute(this, 'role', inputs.length === 2 ? 'group' : null);
    this.#syncDisabled(inputs);
    for (const input of inputs) setAttribute(input, 'aria-orientation', this.#getOrientation());
    this.#applyHostValue(inputs);
    this.#syncValues(inputs);
  }

  protected override validate(): Problem | null {
    const inputs = this.#getInputs();
    if (inputs.length === 0) {
      return { wcag: WCAG_NAME_ROLE_VALUE, message: 'It needs an <input type="range"> as a direct child.' };
    }
    if (inputs.length > 2) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `It holds one <input type="range">, or two for a range, not ${inputs.length}.`,
      };
    }
    return getNameMisuse(this, inputs) ?? getScaleMisuse(inputs) ?? getValueMisuse(this, inputs);
  }

  protected override listen(signal: AbortSignal): void {
    // Capture, so listeners on the inputs already read the clamped value.
    this.addEventListener('input', (event) => this.#handleInput(event), { capture: true, signal });
    this.addEventListener('keydown', (event) => this.#handleKeydown(event), { signal });
    this.addEventListener('pointerdown', (event) => this.#handlePointerDown(event), { signal });
    window.addEventListener('pointermove', (event) => this.#handlePointerMove(event), { signal });
    window.addEventListener('pointerup', () => this.#endDrag(), { signal });
    window.addEventListener('pointercancel', () => this.#endDrag(), { signal });
  }

  #handleInput(event: Event): void {
    const inputs = this.#getInputs();
    const input = event.target;
    if (!isOneOf(input, inputs) || inputs.length > 2) return;

    this.#handOver(input, inputs);
    const values = inputs.map(readValue);
    if (!isSameList(values, this.#values)) {
      this.#values = values;
      this.emit<SliderChangeDetail>('artui-change', { value: values });
    }
    // `artui-change` listeners have seen the user's value; a controlled
    // slider now goes back to its host value until they update it.
    this.update();
  }

  // A thumb pushed past the other stops where they meet and the other one
  // carries the move on, so the first input stays the lower value. The browser
  // keeps a drag on the input it started on; `#handover` remembers that this
  // input now drives the other one until the drag comes back or ends.
  #handOver(input: HTMLInputElement, inputs: HTMLInputElement[]): void {
    const other = inputs.find((candidate) => candidate !== input);
    if (!other) return;
    const sign = input === inputs[0] ? 1 : -1;
    const meetingPoint = this.#handover?.from === input ? this.#handover.meetingPoint : readValue(other);
    const value = readValue(input);
    if ((value - meetingPoint) * sign <= 0) {
      if (this.#handover?.from === input) {
        other.value = String(meetingPoint);
        this.#handover = null;
        input.focus();
        other.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      }
      return;
    }

    input.value = String(meetingPoint);
    if (other.disabled) return;

    const previous = other.value;
    other.value = String(value);
    if (this.#draggedInput === input) {
      this.#handover = { from: input, meetingPoint };
      this.#isPointerDriven = true;
    }
    other.focus();
    // The pointer and the browser's own drag can both report one move.
    if (other.value !== previous) other.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  }

  // Firefox ends its own drag the moment a script sets the dragged input's
  // value, which a hand-over does. From the first hand-over to the release the
  // pointer moves the dragged input here; where the browser's drag lives on,
  // both arrive at the same value.
  #handlePointerMove(event: PointerEvent): void {
    const input = this.#draggedInput;
    const rail = this.#parts?.rail;
    if (!input || !rail || !this.#isPointerDriven) return;
    const value = this.#getPointerValue(event, input, rail);
    if (value === null) return;

    const previous = input.value;
    // As the browser's drag does, the middle of the thumb goes to the pointer.
    // The input itself clamps to min and max and snaps to its step.
    input.value = String(value);
    const isHeldAtMeetingPoint = this.#handover?.from === input;
    if (input.value !== previous || isHeldAtMeetingPoint) {
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    }
  }

  #endDrag(): void {
    const handover = this.#handover;
    this.#draggedInput = null;
    this.#handover = null;
    this.#isPointerDriven = false;
    if (!handover) return;

    const other = this.#getInputs().find((candidate) => candidate !== handover.from);
    other?.focus();
  }

  #handleKeydown(event: KeyboardEvent): void {
    if (event.key !== 'PageUp' && event.key !== 'PageDown') return;
    const inputs = this.#getInputs();
    const input = event.target;
    const largeStep = getNumberAttribute(this, 'large-step', 0);
    if (!isOneOf(input, inputs) || input.disabled || largeStep <= 0) return;

    event.preventDefault();
    const direction = event.key === 'PageUp' ? 1 : -1;
    moveTo(input, readValue(input) + direction * largeStep);
  }

  // A range's inputs only take pointer events on their thumbs, so a press on
  // the bare track lands here and moves the nearest thumb, as a single input
  // does natively.
  #handlePointerDown(event: PointerEvent): void {
    const inputs = this.#getInputs();
    const [first, second] = inputs;
    const parts = this.#parts;
    if (event.button !== 0 || !parts || !first || !second || inputs.length > 2) return;
    if (first.disabled || second.disabled || !event.composedPath().includes(parts.track)) return;
    const pressed = event.composedPath()[0] ?? null;
    if (isOneOf(pressed, inputs)) {
      this.#draggedInput = pressed;
      return;
    }

    const value = this.#getPointerValue(event, first, parts.rail);
    if (value === null) return;
    const target = getNearestInput(first, second, value);

    event.preventDefault();
    target.focus();
    moveTo(target, value);
  }

  #getInputs(): HTMLInputElement[] {
    return [...this.querySelectorAll<HTMLInputElement>(':scope > input[type="range"]')];
  }

  #getOrientation(): 'horizontal' | 'vertical' {
    return this.getAttribute('orientation') === 'vertical' ? 'vertical' : 'horizontal';
  }

  // Tracks which inputs the host disabled, so re-enabling the host never
  // clears a `disabled` the page put on an input itself.
  #syncDisabled(inputs: HTMLInputElement[]): void {
    const isDisabled = isAttributeOn(this, 'disabled');
    for (const input of inputs) {
      if (isDisabled && !input.disabled) {
        input.disabled = true;
        this.#inputsDisabledByHost.add(input);
      } else if (!isDisabled && this.#inputsDisabledByHost.has(input)) {
        input.disabled = false;
        this.#inputsDisabledByHost.delete(input);
      }
    }
  }

  #applyHostValue(inputs: HTMLInputElement[]): void {
    if (!this.hasAttribute('value')) return;
    const values = getTokenList(this, 'value').map(Number);
    inputs.forEach((input, index) => {
      const value = values[index];
      if (value === undefined || !Number.isFinite(value)) return;
      if (input.value !== String(value)) input.value = String(value);
    });
  }

  #syncValues(inputs: HTMLInputElement[]): void {
    const [first] = inputs;
    if (!first) return;
    const values = inputs.map(readValue);
    this.#values = values;

    const { min, max } = getBounds(first);
    for (const [name, value] of Object.entries(getFillProperties(values, min, max))) {
      if (this.style.getPropertyValue(name) !== value) this.style.setProperty(name, value);
    }
    this.#syncParts(inputs, min, max);
  }

  #syncParts(inputs: HTMLInputElement[], min: number, max: number): void {
    this.#parts ??= createParts(this);
    const { minLabel, maxLabel, startValue, endValue } = this.#parts;
    const isShown = isAttributeOn(this, 'show-values');
    const startInput = inputs.length === 2 ? inputs[0] : undefined;
    const endInput = inputs.at(-1);

    setText(minLabel, this.getAttribute('min-label') ?? String(min));
    setText(maxLabel, this.getAttribute('max-label') ?? String(max));
    setText(startValue, startInput ? getValueText(startInput) : '');
    setText(endValue, endInput ? getValueText(endInput) : '');
    minLabel.hidden = !isShown;
    maxLabel.hidden = !isShown;
    startValue.hidden = !isShown || !startInput;
    endValue.hidden = !isShown;
  }

  #getPointerValue(event: PointerEvent, input: HTMLInputElement, rail: HTMLElement): number | null {
    const ratio = this.#getPointerRatio(event, rail);
    if (ratio === null) return null;
    const { min, max } = getBounds(input);
    return min + ratio * (max - min);
  }

  #getPointerRatio(event: PointerEvent, rail: HTMLElement): number | null {
    const rect = rail.getBoundingClientRect();
    const isVertical = this.#getOrientation() === 'vertical';
    const length = isVertical ? rect.height : rect.width;
    if (length === 0) return null;

    const isRtl = getComputedStyle(this).direction === 'rtl';
    let offset = event.clientX - rect.left;
    if (isVertical) offset = rect.bottom - event.clientY;
    else if (isRtl) offset = rect.right - event.clientX;
    return clamp(offset / length, 0, 1);
  }
}

defineElement('artui-slider', ArtuiSliderElement);

/**
 * The fill custom properties for these thumb values, as the element sets
 * them on the host. Exported so a framework layer can render the same
 * `style` on the server and hydrate without a mismatch.
 */
export function getFillProperties(
  values: readonly number[],
  min: number,
  max: number,
): Record<typeof START_PROPERTY | typeof END_PROPERTY, string> {
  const ratios = values.map((value) => (max > min ? clamp((value - min) / (max - min), 0, 1) : 0));
  return {
    [START_PROPERTY]: String(ratios.length > 1 ? (ratios[0] ?? 0) : 0),
    [END_PROPERTY]: String(ratios.at(-1) ?? 0),
  };
}

/**
 * The value a range input with these attributes shows for `value`: clamped
 * to min and max and rounded to the nearest step, as the browser does.
 * Exported so a framework layer formats the value the user will see.
 */
export function toRangeValue(value: number, min: number, max: number, step: number): number {
  const top = Math.max(min, max);
  // An invalid step falls back to the range input's default step of 1.
  const size = step > 0 ? step : 1;
  const clamped = clamp(value, min, top);
  let snapped = min + Math.round((clamped - min) / size) * size;
  if (snapped > top) snapped -= size;
  return Number(snapped.toFixed(Math.max(countDecimals(size), countDecimals(min))));
}

function getNameMisuse(host: HTMLElement, inputs: HTMLInputElement[]): Problem | null {
  if (inputs.length === 2) {
    const groupProblem = getNameProblem(host, { subject: 'The <artui-slider> that groups the two range inputs' });
    // Without a group name the two thumbs read as unrelated sliders.
    if (groupProblem !== null) return { ...groupProblem, wcag: WCAG_INFO_AND_RELATIONSHIPS };
  }

  const subjects = inputs.length === 2 ? ['The first range input', 'The second range input'] : ['The range input'];
  return (
    inputs
      .map((input, index) => getNameProblem(input, { subject: subjects[index] ?? 'A range input', source: 'label' }))
      .find((problem) => problem !== null) ?? null
  );
}

function getScaleMisuse(inputs: HTMLInputElement[]): Problem | null {
  const [first, second] = inputs;
  if (!first) return null;
  const hasSameScale =
    !second || ['min', 'max', 'step'].every((name) => first.getAttribute(name) === second.getAttribute(name));
  if (!hasSameScale) {
    return { wcag: WCAG_NAME_ROLE_VALUE, message: 'Both range inputs need the same min, max and step.' };
  }

  const step = first.getAttribute('step');
  const { min, max } = getBounds(first);
  if (step === null || step === 'any') return null;
  const stepValue = Number(step);
  if (stepValue > 0 && stepValue <= max - min) return null;
  return {
    wcag: WCAG_KEYBOARD,
    message: `step="${step}" is invalid. Use a number above 0 and at most max - min (${max - min}), or "any".`,
  };
}

function getValueMisuse(host: HTMLElement, inputs: HTMLInputElement[]): Problem | null {
  const [first, second] = inputs;
  if (!first) return null;

  const hostValue = host.getAttribute('value');
  const hostValues = hostValue === null ? null : getTokenList(host, 'value').map(Number);
  if (hostValues !== null && !isValueList(hostValues, inputs.length)) {
    const expected = inputs.length === 2 ? 'two numbers separated by a space' : 'one number';
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `value="${hostValue}" needs ${expected}, one per range input.`,
    };
  }

  const { min, max } = getBounds(first);
  const authored = hostValues ?? inputs.map((input) => input.getAttribute('value')).filter(isPresent).map(Number);
  const outside = authored.find((value) => value < min || value > max);
  if (outside !== undefined) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The value ${outside} is outside min ${min} and max ${max}. Use a value in that range.`,
    };
  }

  if (second && readValue(first) > readValue(second)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The first range input (${first.value}) is above the second (${second.value}). Put the lower value first.`,
    };
  }
  return null;
}

function createParts(host: HTMLElement): ShadowParts {
  const root = attachSlottedShadow(host);
  const slot = root.querySelector('slot') ?? document.createElement('slot');
  const parts: ShadowParts = {
    track: createElement('span', { part: 'track' }),
    rail: createElement('span', { part: 'rail' }),
    minLabel: createLabel('min-label'),
    maxLabel: createLabel('max-label'),
    startValue: createLabel('value value-start'),
    endValue: createLabel('value value-end'),
  };
  const fill = createElement('span', { part: 'fill' });
  parts.track.append(parts.rail, fill, slot, parts.startValue, parts.endValue);
  root.append(parts.minLabel, parts.track, parts.maxLabel);
  return parts;
}

// The values are already exposed by the inputs; these copies are visual only.
function createLabel(name: string): HTMLElement {
  return createElement('span', { part: name, 'aria-hidden': 'true' });
}

function moveTo(input: HTMLInputElement, value: number): void {
  const previous = input.value;
  // The input itself clamps to min and max and snaps to its step.
  input.value = String(value);
  if (input.value !== previous) dispatchInputAndChange(input);
}

function getNearestInput(first: HTMLInputElement, second: HTMLInputElement, value: number): HTMLInputElement {
  const toFirst = Math.abs(value - readValue(first));
  const toSecond = Math.abs(value - readValue(second));
  // Two stacked thumbs split by side: a press below them takes the first.
  if (toFirst === toSecond) return value <= readValue(first) ? first : second;
  return toFirst < toSecond ? first : second;
}

function getBounds(input: HTMLInputElement): { min: number; max: number } {
  return { min: getNumberAttribute(input, 'min', 0), max: getNumberAttribute(input, 'max', 100) };
}

function getValueText(input: HTMLInputElement): string {
  return input.getAttribute('aria-valuetext') ?? input.value;
}

function readValue(input: HTMLInputElement): number {
  return Number(input.value);
}

function isValueList(values: number[], count: number): boolean {
  return values.length === count && values.every(Number.isFinite);
}

function isOneOf(target: EventTarget | null, inputs: HTMLInputElement[]): target is HTMLInputElement {
  return inputs.includes(target as HTMLInputElement);
}

function isSameList(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function isPresent<T>(value: T | null): value is T {
  return value !== null;
}

function countDecimals(value: number): number {
  return String(value).split('.')[1]?.length ?? 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
