/**
 * Reading and writing numbers as people type them in their own language:
 * "1,5" in Belgium, "1.5" in the United States, "1 234,5" in France. Shared
 * by the element and its React and Vue layers, so all three step, round and
 * choose a keyboard the same way.
 */

export interface StepOptions {
  min?: number;
  max?: number;
  step: number;
}

/** What `parseNumber` read: a number, `null` for empty text, or `isBad` for text that is not a number. */
export interface ParsedNumber {
  value: number | null;
  isBad?: true;
}

interface NumberSymbols {
  decimal: string;
  group: string;
  /** The size of every group but the last: 3, or 2 where lakh and crore group digits (en-IN). */
  groupSize: number;
  /** The locale's own digits, mapped to 0–9. */
  digits: Map<string, string>;
}

// Characters people put between digits: the decimal separator of one
// locale, the group separator of another, or a space.
const SEPARATORS = new Set(['.', ',', ' ', '\u00a0', '\u202f', "'", '\u2019', '\u066b', '\u066c']);
const SPACES = new Set([' ', '\u00a0', '\u202f']);
// Stepping and comparing count in steps; a float error far below the
// smallest step is noise, not a value between two steps.
const GRID_TOLERANCE = 1e-9;
const SIGNIFICANT_DIGITS = 15;

const symbolCache = new Map<string, NumberSymbols>();

/**
 * Reads `text` as a number written in `locale`. Group separators count only
 * where they group (every three digits), so "1.500" is 1500 in nl-BE; a
 * single separator that cannot group is read as the decimal one, so "1.5"
 * is 1.5 there too. Text it cannot read unambiguously is `isBad`, never a
 * guess: "1,234.5" in nl-BE is not 1.2345.
 */
export function parseNumber(text: string, locale: string): ParsedNumber {
  const symbols = getSymbols(locale);
  const normalized = [...text.trim()].map((char) => symbols.digits.get(char) ?? (char === '\u2212' ? '-' : char)).join('');
  if (normalized === '') return { value: null };

  const sign = /^[+-]/.exec(normalized)?.[0] ?? '';
  const body = normalized.slice(sign.length);
  const runs: string[] = [''];
  const separators: string[] = [];
  for (const char of body) {
    if (char >= '0' && char <= '9') runs[runs.length - 1] += char;
    else if (SEPARATORS.has(char) && runs.at(-1) !== '') {
      separators.push(char);
      runs.push('');
    } else if (SEPARATORS.has(char) && runs.length === 1 && !SPACES.has(char)) {
      // A leading decimal separator: ",5".
      separators.push(char);
      runs.push('');
    } else {
      return BAD;
    }
  }

  const decimalIndex = getDecimalIndex(runs, separators, symbols);
  if (decimalIndex === null) return BAD;
  const integer = runs.slice(0, decimalIndex + 1).join('');
  const fraction = decimalIndex < separators.length ? (runs[decimalIndex + 1] ?? '') : '';
  if (integer === '' && fraction === '') return BAD;

  const value = Number(`${sign}${integer || '0'}.${fraction || '0'}`);
  if (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) return BAD;
  // -0 reads as 0.
  return { value: value + 0 };
}

/**
 * Writes `value` the way `locale` does, grouped and with its own decimal
 * separator. With a `step` it shows as many decimals as the step has, so a
 * price with step 0.01 reads "12,50".
 */
export function formatNumber(value: number, locale: string, step?: number): string {
  const clean = toSignificant(value);
  const stepDecimals = step === undefined ? 0 : countDecimals(step);
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: Math.min(stepDecimals, 100),
    maximumFractionDigits: Math.min(Math.max(stepDecimals, countDecimals(clean)), 100),
  }).format(clean);
}

/**
 * The value `steps` steps away from `value` (negative steps go down), on the
 * grid that starts at `min` (else 0) and within min and max. A value between
 * two steps moves to the next one in that direction. An empty field
 * (`null`) starts at 0, or at min or max when 0 is outside them.
 */
export function getStepped(value: number | null, steps: number, options: StepOptions): number {
  const { min, step } = options;
  if (value === null) return clamp(0, options);

  const base = min ?? 0;
  const position = (value - base) / step;
  const nearest = Math.round(position);
  const isOnGrid = Math.abs(position - nearest) < GRID_TOLERANCE;
  const from = isOnGrid ? nearest : steps > 0 ? Math.floor(position) : Math.ceil(position);
  const index = from + steps;
  return clamp(roundToGrid(base + index * step, options), options);
}

/** True when `value` is a whole number of steps from min (else from 0). */
export function isOnStepGrid(value: number, options: StepOptions): boolean {
  const position = (value - (options.min ?? 0)) / options.step;
  return Math.abs(position - Math.round(position)) < GRID_TOLERANCE;
}

/** The steps just below and just above `value`, to suggest when it lies between two. */
export function getNearestSteps(value: number, options: StepOptions): [number, number] {
  const base = options.min ?? 0;
  const position = (value - base) / options.step;
  return [
    roundToGrid(base + Math.floor(position) * options.step, options),
    roundToGrid(base + Math.ceil(position) * options.step, options),
  ];
}

/**
 * The on-screen keyboard for these bounds: digits only for whole numbers
 * from 0 up, digits and a decimal separator for decimals. A number that can
 * be negative gets the text keyboard, because some phones' number keypads
 * have no minus key (GOV.UK Design System, text input guidance).
 */
export function getInputMode(min: number | undefined, step: number): 'numeric' | 'decimal' | undefined {
  if (min === undefined || min < 0) return undefined;
  return Number.isInteger(step) && Number.isInteger(min) ? 'numeric' : 'decimal';
}

/** True when `locale` is a valid BCP-47 tag. */
export function isValidLocale(locale: string): boolean {
  try {
    new Intl.Locale(locale);
    return true;
  } catch {
    return false;
  }
}

/** `requested` when it is a valid BCP-47 tag, otherwise the browser's language: the user's own settings. */
export function resolveLocale(requested: string | null | undefined): string {
  if (requested && isValidLocale(requested)) return requested;
  return typeof navigator !== 'undefined' && isValidLocale(navigator.language) ? navigator.language : 'en';
}

/** Decimals of `value` as JavaScript writes it, also for 1e-7. */
export function countDecimals(value: number): number {
  const [mantissa = '', exponent = '0'] = String(Math.abs(value)).split('e');
  return Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent));
}

const BAD: ParsedNumber = { value: null, isBad: true };

// Which separator is the decimal one, as an index into `separators`; its
// length when there is none; null when the text cannot be read.
function getDecimalIndex(runs: string[], separators: string[], symbols: NumberSymbols): number | null {
  const decimalAt = separators.indexOf(symbols.decimal);
  if (decimalAt !== -1) {
    if (separators.indexOf(symbols.decimal, decimalAt + 1) !== -1 || decimalAt !== separators.length - 1) return null;
    return isGrouped(runs.slice(0, decimalAt + 1), separators.slice(0, decimalAt), symbols) ? decimalAt : null;
  }
  if (separators.length === 0) return 0;
  if (isGrouped(runs, separators, symbols)) return separators.length;
  // One separator that does not group: read it as the decimal one.
  const [only] = separators;
  return separators.length === 1 && only !== undefined && !SPACES.has(only) ? 0 : null;
}

// Integer digits split by one kind of separator into proper groups: the
// first of 1 to groupSize digits, then groupSize each, the last of three.
function isGrouped(runs: string[], separators: string[], symbols: NumberSymbols): boolean {
  if (separators.length === 0) return true;
  const [kind] = separators;
  if (kind === symbols.decimal || separators.some((separator) => separator !== kind)) return false;
  const [first = '', ...rest] = runs;
  const last = rest.at(-1) ?? '';
  return (
    first.length >= 1 &&
    first.length <= Math.max(symbols.groupSize, 3) &&
    last.length === 3 &&
    rest.slice(0, -1).every((run) => run.length === symbols.groupSize)
  );
}

function getSymbols(locale: string): NumberSymbols {
  const cached = symbolCache.get(locale);
  if (cached) return cached;

  const format = new Intl.NumberFormat(locale);
  const parts = format.formatToParts(1234567.5);
  const integers = parts.filter((part) => part.type === 'integer').map((part) => part.value.length);
  const plain = new Intl.NumberFormat(locale, { useGrouping: false });
  const digits = new Map<string, string>();
  for (let digit = 0; digit <= 9; digit += 1) {
    const local = plain.format(digit);
    if (local !== String(digit)) digits.set(local, String(digit));
  }
  const symbols: NumberSymbols = {
    decimal: parts.find((part) => part.type === 'decimal')?.value ?? '.',
    group: parts.find((part) => part.type === 'group')?.value ?? ',',
    groupSize: integers.length > 2 ? (integers[1] ?? 3) : 3,
    digits,
  };
  symbolCache.set(locale, symbols);
  return symbols;
}

function roundToGrid(value: number, { min, step }: StepOptions): number {
  const decimals = Math.max(countDecimals(step), countDecimals(min ?? 0));
  return Number(value.toFixed(Math.min(decimals, 100)));
}

// Within min and max; a max between two steps gives the step below it.
function clamp(value: number, options: StepOptions): number {
  const { min, max } = options;
  if (max !== undefined && value > max) {
    const top = roundToGrid((min ?? 0) + Math.floor(((max - (min ?? 0)) / options.step) + GRID_TOLERANCE) * options.step, options);
    return min !== undefined && top < min ? min : top;
  }
  if (min !== undefined && value < min) return min;
  return value;
}

function toSignificant(value: number): number {
  return Number(value.toPrecision(SIGNIFICANT_DIGITS));
}
