import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { ensureId, getTokenList, setAttribute } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './progress.css';

import type { Problem } from '../../lib/dev-report';

/**
 * Set by the React and Vue layers until they have hydrated: the element then
 * leaves the region alone, which the framework is still comparing with its
 * server HTML.
 */
export const HYDRATING_ATTRIBUTE = 'data-artui-hydrating';

const DEFAULT_COMPLETE_MESSAGE = '{label}: complete';
const ARIA_VALUE_ATTRIBUTES = ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'];
// "72%", "72 %", "72,5%": a text that says no more than the bar itself does.
const PERCENTAGE = /^(\d+(?:[.,]\d+)?)\s?%$/;

/**
 * The aria-valuetext for a visible value text, or null when the text says
 * nothing beyond the percentage screen readers already make of the value.
 * `fraction` is how full the bar is, from 0 to 1; null while indeterminate.
 * The React and Vue layers use it to render the same markup as the element.
 */
export function getAriaValueText(text: string, fraction: number | null): string | null {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  if (trimmed === '') return null;
  const percentage = PERCENTAGE.exec(trimmed)?.[1];
  if (fraction !== null && percentage !== undefined) {
    if (Math.round(Number(percentage.replace(',', '.'))) === Math.round(fraction * 100)) return null;
  }
  return trimmed;
}

/**
 * `<artui-progress>` wraps one `<progress>`, which is the progress bar to
 * browsers and screen readers, with or without script. Leave `value` out
 * while the progress is unknown.
 *
 *   <label for="upload">Uploading files</label>
 *   <artui-progress region="files">
 *     <progress id="upload" max="8" value="3"></progress>
 *     <span data-artui-value>3 of 8 files</span>
 *   </artui-progress>
 *
 * A `[data-artui-value]` child is the value as people see it; the element
 * gives it to the bar as `aria-valuetext`, unless it is only the
 * percentage, and hides the copy, so screen readers hear it once, on the bar.
 *
 * `region` is the id of the part of the page the progress loads. While the
 * bar runs, that region has `aria-busy="true"` and the bar's id in its
 * `aria-describedby`; both go when the bar is complete or leaves the page.
 * Reaching `max` is announced once through a polite live region:
 * `complete-message`, with `{label}` for the bar's name.
 */
export class ArtuiProgressElement extends ArtuiElement {
  readonly #liveRegion = createLiveRegion(attachSlottedShadow(this));
  /** The region this element marked busy, with the id it added to its aria-describedby. */
  #busy: { region: Element; id: string } | null = null;
  #hasWrittenValueText = false;
  /** Whether the bar was complete at the last sync; null before the first, so a bar complete on load is not announced. */
  #wasComplete: boolean | null = null;

  override disconnectedCallback(): void {
    this.#releaseRegion();
    this.#wasComplete = null;
    super.disconnectedCallback();
  }

  protected sync(): void {
    const bar = this.#getBar();
    if (!bar) {
      this.#releaseRegion();
      return;
    }
    const isComplete = bar.position === 1;
    this.#syncValueText(bar);
    if (!this.hasAttribute(HYDRATING_ATTRIBUTE)) this.#syncRegion(bar, isComplete);
    if (isComplete && this.#wasComplete === false) this.#announceCompletion(bar);
    this.#wasComplete = isComplete;
  }

  protected override validate(): Problem | null {
    reportWarning(this, getRegionWarning(this.#getRegion()));
    return getMisuse(this, this.getAttribute('region'), this.#getRegion());
  }

  #getBar(): HTMLProgressElement | null {
    return this.querySelector(':scope > progress');
  }

  #getRegion(): HTMLElement | null {
    const id = this.getAttribute('region');
    return id ? (this.getRootNode() as Document | ShadowRoot).getElementById(id) : null;
  }

  #syncValueText(bar: HTMLProgressElement): void {
    const text = this.querySelector(':scope > [data-artui-value]');
    if (!text) {
      if (this.#hasWrittenValueText) bar.removeAttribute('aria-valuetext');
      this.#hasWrittenValueText = false;
      return;
    }
    setAttribute(text, 'aria-hidden', 'true');
    setAttribute(bar, 'aria-valuetext', getAriaValueText(text.textContent ?? '', bar.position < 0 ? null : bar.position));
    this.#hasWrittenValueText = true;
  }

  #syncRegion(bar: HTMLProgressElement, isComplete: boolean): void {
    const region = isComplete ? null : this.#getRegion();
    if (region !== this.#busy?.region) this.#releaseRegion();
    if (!region) return;

    const id = ensureId(bar, 'artui-progress');
    const describedBy = getTokenList(region, 'aria-describedby');
    setAttribute(region, 'aria-busy', 'true');
    if (!describedBy.includes(id)) setAttribute(region, 'aria-describedby', [...describedBy, id].join(' '));
    this.#busy = { region, id };
  }

  // Only what this element added goes: the region's own descriptions stay.
  #releaseRegion(): void {
    if (!this.#busy) return;
    const { region, id } = this.#busy;
    const describedBy = getTokenList(region, 'aria-describedby').filter((token) => token !== id);
    setAttribute(region, 'aria-busy', null);
    setAttribute(region, 'aria-describedby', describedBy.length > 0 ? describedBy.join(' ') : null);
    this.#busy = null;
  }

  #announceCompletion(bar: HTMLProgressElement): void {
    const message = this.getAttribute('complete-message') ?? DEFAULT_COMPLETE_MESSAGE;
    this.#liveRegion.announce(message.replaceAll('{label}', getAccessibleName(bar, 'label')));
  }
}

defineElement('artui-progress', ArtuiProgressElement);

function getMisuse(host: HTMLElement, regionId: string | null, region: HTMLElement | null): Problem | null {
  const bars = host.querySelectorAll<HTMLProgressElement>(':scope > progress');
  const bar = bars[0];
  if (!bar) return { wcag: WCAG_NAME_ROLE_VALUE, message: 'Put one <progress> directly inside <artui-progress>.' };
  if (bars.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It wraps one progress bar. Give each <progress> its own <artui-progress>.',
    };
  }
  const problem =
    getAriaValueMisuse(bar) ??
    getRangeMisuse(bar) ??
    getNameProblem(bar, { subject: 'The progress bar', source: 'label', shouldRejectConflicts: true });
  if (problem || regionId === null || region) return problem;
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: `It has region="${regionId}", but no element has that id. Use the id of the part of the page the progress loads.`,
  };
}

function getAriaValueMisuse(bar: HTMLProgressElement): Problem | null {
  const attribute = ARIA_VALUE_ATTRIBUTES.find((name) => bar.hasAttribute(name));
  if (!attribute) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `Remove ${attribute}. The browser reads the value, minimum and maximum from value and max, and an ARIA copy that is not kept in step contradicts them.`,
  };
}

// Read from the attributes: the value and max properties are already
// clamped, which hides the mistake.
function getRangeMisuse(bar: HTMLProgressElement): Problem | null {
  const rawMax = bar.getAttribute('max');
  if (rawMax !== null && !(toNumber(rawMax) > 0)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The progress bar has max="${rawMax}". Use a number above 0: the browser replaces it with 1.`,
    };
  }
  const rawValue = bar.getAttribute('value');
  if (rawValue === null) return null;
  const value = toNumber(rawValue);
  if (Number.isNaN(value)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The progress bar has value="${rawValue}", which is not a number. Write a number, or leave value out while the progress is unknown.`,
    };
  }
  if (value >= 0 && value <= bar.max) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The progress bar has value="${rawValue}", outside 0 to ${bar.max}. Keep value between 0 and max: the browser shows it as ${bar.value}.`,
  };
}

// aria-busy and aria-describedby on an element without a role reach no
// screen reader: there is nothing for them to describe.
function getRegionWarning(region: HTMLElement | null): Problem | null {
  if (!region || region.hasAttribute('role') || !['div', 'span'].includes(region.localName)) return null;
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: `The region "${region.id}" is a <${region.localName}> without a role, so screen readers ignore its aria-busy and aria-describedby. Make it a named landmark, such as <section aria-label="Results">.`,
  };
}

function toNumber(raw: string): number {
  return raw.trim() === '' ? Number.NaN : Number(raw);
}
