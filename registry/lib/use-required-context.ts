/**
 * Reading the React context a compound component's root provides, so a part
 * rendered outside its root fails loudly instead of rendering broken markup.
 */

import { useContext } from 'react';

import type { Context } from 'react';

/** Returns the context value, or throws `message` when no provider is above. */
export function useRequiredContext<T>(context: Context<T | null>, message: string): T {
  const value = useContext(context);
  if (value === null) throw new Error(message);
  return value;
}
