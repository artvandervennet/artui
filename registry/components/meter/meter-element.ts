import { getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { setAttribute } from '../../lib/dom';
import { WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './meter.css';

import type { Problem } from '../../lib/dev-report';

// NOTE: lib/wcag.ts has no constant for Use of Color yet.
const WCAG_USE_OF_COLOR = '1.4.1';
const ARIA_VALUE_ATTRIBUTES = ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'];
// "72%", "72 %", "72,5%": a text that says no more than the meter itself does.
const PERCENTAGE = /^(\d+(?:[.,]\d+)?)\s?%$/;

/** Where the value sits, as the browser colours it: good, worse, or worst. */
type MeterRegion = 'optimum' | 'suboptimum' | 'even-less-good';

/**
 * The aria-valuetext for a visible value text, or null when the text says
 * nothing beyond the percentage screen readers already make of the value.
 * `fraction` is how far the value is from min to max, from 0 to 1. The React
 * and Vue layers use it to render the same markup as the element.
 */
export function getAriaValueText(text: string, fraction: number): string | null {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  if (trimmed === '') return null;
  const percentage = PERCENTAGE.exec(trimmed)?.[1];
  if (percentage !== undefined && Math.round(Number(percentage.replace(',', '.'))) === Math.round(fraction * 100)) {
    return null;
  }
  return trimmed;
}

/**
 * `<artui-meter>` wraps one `<meter>`: a measurement within a known range,
 * such as disk space or a password's strength, which is a meter to browsers
 * and screen readers with or without script.
 *
 *   <label for="disk">Disk used</label>
 *   <artui-meter>
 *     <meter id="disk" max="100" low="70" high="90" optimum="20" value="80"></meter>
 *     <span data-artui-value>80 of 100 GB, almost full</span>
 *   </artui-meter>
 *
 * A `[data-artui-value]` child is the value as people see it; the element
 * gives it to the meter as `aria-valuetext`, unless it is only the
 * percentage, and hides the copy, so screen readers hear it once. With
 * `low`, `high` and `optimum` the browser colours a worse value differently;
 * in development the element reports such a value without a value text,
 * because then only the colour says it.
 */
export class ArtuiMeterElement extends ArtuiElement {
  #hasWrittenValueText = false;

  protected sync(): void {
    const meter = this.querySelector<HTMLMeterElement>(':scope > meter');
    const text = this.querySelector(':scope > [data-artui-value]');
    if (!meter) return;
    if (!text) {
      if (this.#hasWrittenValueText) meter.removeAttribute('aria-valuetext');
      this.#hasWrittenValueText = false;
      return;
    }
    const fraction = (meter.value - meter.min) / (meter.max - meter.min);
    setAttribute(text, 'aria-hidden', 'true');
    setAttribute(meter, 'aria-valuetext', getAriaValueText(text.textContent ?? '', fraction));
    this.#hasWrittenValueText = true;
  }

  protected override validate(): Problem | null {
    const meters = this.querySelectorAll<HTMLMeterElement>(':scope > meter');
    const meter = meters[0];
    if (!meter) return { wcag: WCAG_NAME_ROLE_VALUE, message: 'Put one <meter> directly inside <artui-meter>.' };
    if (meters.length > 1) {
      return { wcag: WCAG_NAME_ROLE_VALUE, message: 'It wraps one meter. Give each <meter> its own <artui-meter>.' };
    }
    return (
      getAriaValueMisuse(meter) ??
      getRangeMisuse(meter) ??
      getNameProblem(meter, { subject: 'The meter', source: 'label', shouldRejectConflicts: true }) ??
      this.#getColourOnlyMisuse(meter)
    );
  }

  #getColourOnlyMisuse(meter: HTMLMeterElement): Problem | null {
    const text = this.querySelector(':scope > [data-artui-value]')?.textContent?.trim() ?? '';
    if (text !== '' || getMeterRegion(meter) === 'optimum') return null;
    return {
      wcag: WCAG_USE_OF_COLOR,
      message:
        'The value is in a range the meter marks as worse, which only its colour shows. Add a value text that says so, such as "Almost full": a [data-artui-value] child, or valueText in React and Vue.',
    };
  }
}

defineElement('artui-meter', ArtuiMeterElement);

function getAriaValueMisuse(meter: HTMLMeterElement): Problem | null {
  const attribute = ARIA_VALUE_ATTRIBUTES.find((name) => meter.hasAttribute(name));
  if (!attribute) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `Remove ${attribute}. The browser reads the value, minimum and maximum from value, min and max, and an ARIA copy that is not kept in step contradicts them.`,
  };
}

// Read from the attributes: the properties are already clamped into the
// range, which hides the mistake.
function getRangeMisuse(meter: HTMLMeterElement): Problem | null {
  const min = readNumber(meter, 'min') ?? 0;
  const max = readNumber(meter, 'max') ?? 1;
  if (!(min < max)) {
    return { wcag: WCAG_NAME_ROLE_VALUE, message: `The meter has min="${min}" and max="${max}". Make min less than max.` };
  }

  const rawValue = meter.getAttribute('value');
  if (rawValue === null) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'The meter has no value. Add one: a meter always measures something, and without value the browser shows the minimum.',
    };
  }
  if (Number.isNaN(toNumber(rawValue))) {
    return { wcag: WCAG_NAME_ROLE_VALUE, message: `The meter has value="${rawValue}", which is not a number.` };
  }

  for (const name of ['value', 'low', 'high', 'optimum'] as const) {
    const raw = meter.getAttribute(name);
    const number = raw === null ? Number.NaN : toNumber(raw);
    if (Number.isNaN(number) || (number >= min && number <= max)) continue;
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The meter has ${name}="${raw}", outside ${min} to ${max}. Keep it between min and max: the browser shows it as ${meter[name]}.`,
    };
  }

  const low = readNumber(meter, 'low');
  const high = readNumber(meter, 'high');
  if (low === null || high === null || low <= high) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The meter has low="${low}" above high="${high}". Make low at most high: low marks where the low range ends, high where the high range starts.`,
  };
}

function readNumber(meter: HTMLMeterElement, name: string): number | null {
  const raw = meter.getAttribute(name);
  if (raw === null) return null;
  const number = toNumber(raw);
  return Number.isNaN(number) ? null : number;
}

function toNumber(raw: string): number {
  return raw.trim() === '' ? Number.NaN : Number(raw);
}

/**
 * Which range the browser draws the value in, by the HTML rules: optimum
 * says which end is good. Below `low` and above `high` when it sits
 * between them, or the far side of the range from optimum otherwise.
 */
function getMeterRegion(meter: HTMLMeterElement): MeterRegion {
  const { value, low, high, optimum } = meter;
  if (optimum < low) {
    if (value <= low) return 'optimum';
    return value <= high ? 'suboptimum' : 'even-less-good';
  }
  if (optimum > high) {
    if (value >= high) return 'optimum';
    return value >= low ? 'suboptimum' : 'even-less-good';
  }
  return value >= low && value <= high ? 'optimum' : 'suboptimum';
}
