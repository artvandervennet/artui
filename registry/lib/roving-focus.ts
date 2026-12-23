/** Keyboard navigation between sibling items (summaries, menu items, options). */

export interface RovingOptions {
  /** Which arrow keys move: Up/Down, Left/Right or all four. Default "vertical". */
  orientation?: 'vertical' | 'horizontal' | 'both';
  /** Wrap from the last item to the first and back. Default true. */
  shouldLoop?: boolean;
  /** The items run right to left, so Left and Right swap. Pass `element.matches(':dir(rtl)')`. Default false. */
  isRtl?: boolean;
}

const NEXT_KEYS = { vertical: ['ArrowDown'], horizontal: ['ArrowRight'], both: ['ArrowDown', 'ArrowRight'] };
const PREVIOUS_KEYS = { vertical: ['ArrowUp'], horizontal: ['ArrowLeft'], both: ['ArrowUp', 'ArrowLeft'] };

/**
 * Returns the item a keydown in a menu or listbox moves focus to: the arrow
 * keys, Home and End as in `getRovingTarget`, then a printable key as
 * typeahead. Null when the key moves nothing.
 */
export function getNavigationTarget<T extends HTMLElement>(
  items: readonly T[],
  current: T | null,
  event: KeyboardEvent,
  options?: RovingOptions,
): T | null {
  const target = getRovingTarget(items, current, event.key, options);
  if (target || !isTypeaheadKey(event)) return target;
  return getTypeaheadTarget(items, current, event.key);
}

/**
 * Returns the item `key` should move focus to, or null when the key is not a
 * navigation key. `current` is the item that has focus now (or null).
 */
function getRovingTarget<T extends HTMLElement>(
  items: readonly T[],
  current: T | null,
  key: string,
  { orientation = 'vertical', shouldLoop = true, isRtl = false }: RovingOptions = {},
): T | null {
  const last = items.length - 1;
  if (last < 0) return null;
  if (key === 'Home') return items[0] ?? null;
  if (key === 'End') return items[last] ?? null;

  const step = getStep(isRtl ? getMirroredKey(key) : key, orientation);
  if (step === 0) return null;

  const index = current ? items.indexOf(current) : -1;
  if (index === -1) return items[step === 1 ? 0 : last] ?? null;

  const next = index + step;
  if (next >= 0 && next <= last) return items[next] ?? null;
  if (!shouldLoop) return current;
  return items[step === 1 ? 0 : last] ?? null;
}

function getStep(key: string, orientation: NonNullable<RovingOptions['orientation']>): -1 | 0 | 1 {
  if (NEXT_KEYS[orientation].includes(key)) return 1;
  if (PREVIOUS_KEYS[orientation].includes(key)) return -1;
  return 0;
}

function getMirroredKey(key: string): string {
  if (key === 'ArrowLeft') return 'ArrowRight';
  if (key === 'ArrowRight') return 'ArrowLeft';
  return key;
}

// Space activates the focused item, so it never searches.
function isTypeaheadKey(event: KeyboardEvent): boolean {
  return event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey;
}

// The first item after `current` whose text starts with `query`
// (case-insensitive), wrapping around.
function getTypeaheadTarget<T extends HTMLElement>(items: readonly T[], current: T | null, query: string): T | null {
  const needle = query.toLowerCase();
  const start = current ? items.indexOf(current) + 1 : 0;
  const ordered = [...items.slice(start), ...items.slice(0, start)];
  return ordered.find((item) => (item.textContent ?? '').trim().toLowerCase().startsWith(needle)) ?? null;
}
