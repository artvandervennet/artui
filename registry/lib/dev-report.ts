/**
 * Development-time misuse reporting, shared by every artui element.
 *
 * An element describes what is wrong with a `Problem`; this module decides
 * whether anyone should hear about it (development only), logs it once and
 * marks the element so `dev-report.css` can paint the overlay.
 */

import './dev-report.css';

export interface Problem {
  /** WCAG success criterion the misuse breaks, e.g. "1.1.1". */
  wcag?: string;
  message: string;
}

const ERROR_ATTRIBUTE = 'data-artui-error';

const reportedMessages = new WeakMap<Element, string>();
const warnedMessages = new WeakMap<Element, string>();

/**
 * Marks `element` as misused (or clears the mark when `problem` is null).
 * Does nothing in production.
 */
export function reportProblem(element: Element, problem: Problem | null): void {
  if (!isDev() || problem === null) {
    element.removeAttribute(ERROR_ATTRIBUTE);
    reportedMessages.delete(element);
    return;
  }

  element.setAttribute(ERROR_ATTRIBUTE, problem.message);
  if (reportedMessages.get(element) === problem.message) return;

  reportedMessages.set(element, problem.message);
  console.error(formatProblem(element, problem));
}

/**
 * Logs something that works but should be better (or forgets it when `problem`
 * is null), without marking the element: the overlay is for misuse only.
 * Does nothing in production.
 */
export function reportWarning(element: Element, problem: Problem | null): void {
  if (!isDev() || problem === null) {
    warnedMessages.delete(element);
    return;
  }
  if (warnedMessages.get(element) === problem.message) return;

  warnedMessages.set(element, problem.message);
  console.warn(formatProblem(element, problem));
}

/**
 * True in a bundler's development build, or when the page opts in with
 * `globalThis.ARTUI_DEV = true` or `<meta name="artui-dev">`.
 */
export function isDev(): boolean {
  return (
    isBundlerDev() ||
    (globalThis as { ARTUI_DEV?: unknown }).ARTUI_DEV === true ||
    (typeof document !== 'undefined' && document.querySelector('meta[name="artui-dev"]') !== null)
  );
}

function formatProblem(element: Element, problem: Problem): string {
  const wcagSuffix = problem.wcag ? ` [WCAG ${problem.wcag}]` : '';
  return `[artui] <${element.localName}>${wcagSuffix}: ${problem.message}`;
}

// Module-scoped, so the file type-checks in projects without Node's types
// and does not clash with them where they exist. It emits no code.
declare const process: { env: { NODE_ENV?: string } };

function isBundlerDev(): boolean {
  try {
    // NOTE: no `typeof process` guard. Bundlers replace the whole expression
    // at build time; in a browser without a bundler the read throws.
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
}
