/**
 * Class names for the React layers: the class an artui part always carries,
 * plus the one the consumer passes.
 */

/** Appends `className` to `base` when there is one. */
export function withClassName(base: string, className: string | undefined): string {
  return className ? `${base} ${className}` : base;
}
