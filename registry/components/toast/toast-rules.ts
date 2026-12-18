/**
 * What the options of a toast and the attributes of `<artui-toaster>` mean,
 * and when they are misused. These functions only read; the toaster decides
 * what to render and what to report.
 */

import { isPlaceholderText } from '../../lib/accessible-name';
import { getNumberAttribute } from '../../lib/dom';
import { WCAG_NAME_ROLE_VALUE, WCAG_STATUS_MESSAGES, WCAG_TIMING_ADJUSTABLE } from '../../lib/wcag';

import type { Problem } from '../../lib/dev-report';
import type { ToastPosition, ToastType } from './toast-types';

/** A toast as the toaster shows it: every option read, defaulted and checked. */
export interface ResolvedToast {
  type: ToastType;
  title: string;
  description: string;
  duration: number | null;
  action: { label: string; onAction: unknown } | null;
  problem: Problem | null;
}

/** What `show()` can receive at runtime from code the types did not check. */
interface UncheckedOptions {
  title?: unknown;
  description?: unknown;
  type?: unknown;
  duration?: number | null;
  action?: { label?: unknown; onAction?: unknown };
}

/** The one tag the toaster is registered and looked up under. */
export const TOASTER_TAG = 'artui-toaster';

const TOAST_TYPES: readonly ToastType[] = ['info', 'success', 'warning', 'error'];
const POSITIONS: readonly ToastPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];
const DEFAULT_DURATION = 10_000;
// Shorter than this, a toast with an action or an error can vanish before it is read (WCAG 2.2.1).
const MIN_READING_DURATION = 10_000;

/**
 * Reads `options` into the toast to show and the misuse to report, if any.
 * A toast with an action stays at least 10000 ms; an unknown type shows as info.
 */
export function resolveToast(options: UncheckedOptions, defaultDuration: number | null): ResolvedToast {
  const requested = options.duration === undefined ? defaultDuration : options.duration;
  const action = options.action
    ? { label: toText(options.action.label), onAction: options.action.onAction }
    : null;
  const isShort = requested !== null && requested < MIN_READING_DURATION;
  return {
    type: isToastType(options.type) ? options.type : 'info',
    title: toText(options.title),
    description: toText(options.description),
    duration: action && isShort ? MIN_READING_DURATION : requested,
    action,
    problem: getOptionsProblem(options, requested),
  };
}

/** The toaster's `default-duration` in milliseconds, or null for `"none"`. */
export function getDefaultDuration(toaster: Element): number | null {
  if (toaster.getAttribute('default-duration') === 'none') return null;
  const duration = getNumberAttribute(toaster, 'default-duration', DEFAULT_DURATION);
  return duration >= 0 ? duration : DEFAULT_DURATION;
}

/** The toaster's `max-visible`, or Infinity when it sets no valid limit. */
export function getMaxVisible(toaster: Element): number {
  const count = getNumberAttribute(toaster, 'max-visible', Infinity);
  return isWholeCount(count) ? count : Infinity;
}

/** A layer's `defaultDuration` as the `default-duration` attribute: null keeps toasts, as "none". */
export function toDefaultDurationAttribute(duration: number | null | undefined): string | undefined {
  if (duration === undefined) return undefined;
  return duration === null ? 'none' : String(duration);
}

/** A layer's `maxVisible` as the `max-visible` attribute, left off for a value that is not a number. */
export function toMaxVisibleAttribute(count: number | undefined): string | undefined {
  return count !== undefined && Number.isFinite(count) ? String(count) : undefined;
}

/** Misuse of the toaster itself: where it sits, what it holds and its attributes. */
export function getToasterProblem(toaster: HTMLElement): Problem | null {
  const first = document.querySelector(TOASTER_TAG);
  if (first === null) {
    return { message: 'It must be in the page itself, not in a shadow root, or toast.show() cannot find it.' };
  }
  if (first !== toaster) {
    return { message: 'Only the first <artui-toaster> on a page shows toasts. Remove this one.' };
  }
  if (toaster.childElementCount > 0 || (toaster.textContent ?? '').trim() !== '') {
    return { message: 'It takes no content: toasts come from toast.show(). Remove what is inside it.' };
  }
  return getAttributeProblem(toaster);
}

function getOptionsProblem(options: UncheckedOptions, duration: number | null): Problem | null {
  const title = toText(options.title);
  if (isPlaceholderText(title)) {
    return {
      wcag: WCAG_STATUS_MESSAGES,
      message: `Toast title "${title}" is empty or a placeholder. Pass the message itself, such as "Profile saved."`,
    };
  }
  if (options.type !== undefined && !isToastType(options.type)) {
    return { message: `type "${String(options.type)}" is not a toast type. Use info, success, warning or error.` };
  }
  if (options.action) return getActionProblem(options.action, options.duration);
  if (options.type === 'error' && duration !== null && duration < MIN_READING_DURATION) {
    return {
      wcag: WCAG_TIMING_ADJUSTABLE,
      message: `An error toast without an action disappears after ${duration} ms. Use duration: null, or 10000 ms or more, so everyone has time to read it.`,
    };
  }
  return null;
}

function getActionProblem(
  action: NonNullable<UncheckedOptions['action']>,
  duration: number | null | undefined,
): Problem | null {
  const label = toText(action.label);
  if (isPlaceholderText(label)) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `Action label "${label}" is empty or a placeholder. Name what the button does, such as "Undo".`,
    };
  }
  if (typeof action.onAction !== 'function') {
    return { message: `The "${label}" action has no onAction function. Pass the function the button should run.` };
  }
  // Only a duration the caller asked for: a short default-duration is raised without a report.
  if (typeof duration === 'number' && duration < MIN_READING_DURATION) {
    return {
      wcag: WCAG_TIMING_ADJUSTABLE,
      message: `A toast with an action needs 10000 ms or more; ${duration} ms was raised to 10000. Pass 10000 or more, or null to keep it until it is dismissed.`,
    };
  }
  return null;
}

function getAttributeProblem(toaster: HTMLElement): Problem | null {
  const position = toaster.getAttribute('position');
  if (position !== null && !(POSITIONS as readonly string[]).includes(position)) {
    return {
      message: `position="${position}" is not supported. Use top-left, top-center, top-right, bottom-left, bottom-center or bottom-right.`,
    };
  }
  const maxVisible = toaster.getAttribute('max-visible');
  if (maxVisible !== null && !isWholeCount(Number(maxVisible))) {
    return {
      message: `max-visible="${maxVisible}" is not a whole number above 0. Use a count such as "3", or remove it to show every toast.`,
    };
  }
  const duration = toaster.getAttribute('default-duration');
  if (duration !== null && duration !== 'none' && !isDuration(duration)) {
    return {
      message: `default-duration="${duration}" is not a duration. Use milliseconds such as "10000", or "none" to keep toasts until they are dismissed.`,
    };
  }
  return null;
}

function isToastType(value: unknown): value is ToastType {
  return (TOAST_TYPES as readonly unknown[]).includes(value);
}

function isWholeCount(value: number): boolean {
  return Number.isInteger(value) && value >= 1;
}

function isDuration(value: string): boolean {
  return value.trim() !== '' && Number(value) >= 0;
}

function toText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
