/**
 * Reading what a Vue compound component's root provides, so a part rendered
 * outside its root fails loudly instead of rendering broken markup. The Vue
 * counterpart of `lib/use-required-context.ts`.
 */

import { inject } from 'vue';

import type { InjectionKey } from 'vue';

/** Returns the provided value, or throws `message` when no ancestor provides `key`. */
export function useRequiredInject<T>(key: InjectionKey<T>, message: string): T {
  const value = inject(key, null);
  if (value === null) throw new Error(message);
  return value;
}
