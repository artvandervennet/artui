/**
 * Compile-time checks on number literals, shared by the React and Vue layers:
 * `min` above `max`, a `step` of 0 or less, and a starting value outside min
 * and max. They only bite on literals (`min={10}`); a value of type `number`
 * passes and is checked by the element at runtime.
 */

/** The props a layer checks; each slot holds the literal the caller wrote, or `number`. */
export type NumberFieldScale<Min extends number, Max extends number, Step extends number> = {
  /** The lowest number. ArrowDown and the decrease button stop here. */
  min?: Min;
  /** The highest number. Must not be below min. */
  max?: IsAbove<Min, Max> extends true ? `max (${Max}) is below min (${Min}). Swap them.` : Max;
  /** What ArrowUp and ArrowDown add, and the grid every number must sit on, counted from min. Above 0. Default 1. */
  step?: IsAbove<Step, 0> extends false ? `step (${Step}) must be above 0.` : Step;
  /** What PageUp and PageDown add: a whole number of steps. Default ten steps. */
  largeStep?: number;
};

/** A literal starting value outside min and max becomes a message the caller sees in the error. */
export type NumberFieldValue<Min extends number, Max extends number, Value extends number> =
  IsAbove<Min, Value> extends true
    ? `The value ${Value} is below min (${Min}).`
    : IsAbove<Value, Max> extends true
      ? `The value ${Value} is above max (${Max}).`
      : Value;

/**
 * `true` when A > B, `false` when A <= B, `boolean` when either is not a
 * literal or is written with an exponent (1e21), so nothing is refused.
 */
export type IsAbove<A extends number, B extends number> = number extends A
  ? boolean
  : number extends B
    ? boolean
    : `${A}` extends `${string}e${string}`
      ? boolean
      : `${B}` extends `${string}e${string}`
        ? boolean
        : CompareSigned<`${A}`, `${B}`> extends 1
          ? true
          : false;

type CompareSigned<A extends string, B extends string> = A extends `-${infer AbsA}`
  ? B extends `-${infer AbsB}`
    ? Negate<Compare<AbsA, AbsB>>
    : -1
  : B extends `-${string}`
    ? 1
    : Compare<A, B>;

type Negate<C extends -1 | 0 | 1> = C extends 1 ? -1 : C extends -1 ? 1 : 0;

// Two non-negative decimals as JavaScript writes them: no leading zeros, no
// trailing zeros after the point.
type Compare<A extends string, B extends string> =
  CompareLength<Whole<A>, Whole<B>> extends infer ByLength extends -1 | 1
    ? ByLength
    : CompareDigits<Whole<A>, Whole<B>> extends infer ByWhole extends -1 | 1
      ? ByWhole
      : CompareFraction<Fraction<A>, Fraction<B>>;

type Whole<S extends string> = S extends `${infer W}.${string}` ? W : S;
type Fraction<S extends string> = S extends `${string}.${infer F}` ? F : '';

type CompareLength<A extends string, B extends string> = A extends `${infer _HeadA}${infer RestA}`
  ? B extends `${infer _HeadB}${infer RestB}`
    ? CompareLength<RestA, RestB>
    : 1
  : B extends ''
    ? 0
    : -1;

type CompareDigits<A extends string, B extends string> = A extends `${infer HeadA}${infer RestA}`
  ? B extends `${infer HeadB}${infer RestB}`
    ? HeadA extends HeadB
      ? CompareDigits<RestA, RestB>
      : IsDigitAbove<HeadA, HeadB> extends true
        ? 1
        : -1
    : 1
  : B extends ''
    ? 0
    : -1;

// The fraction is compared digit by digit; the shorter one is padded with zeros.
type CompareFraction<A extends string, B extends string> = A extends `${infer HeadA}${infer RestA}`
  ? B extends `${infer HeadB}${infer RestB}`
    ? HeadA extends HeadB
      ? CompareFraction<RestA, RestB>
      : IsDigitAbove<HeadA, HeadB> extends true
        ? 1
        : -1
    : 1
  : B extends ''
    ? 0
    : -1;

type IsDigitAbove<A extends string, B extends string> = '0123456789' extends `${string}${B}${string}${A}${string}`
  ? true
  : false;
