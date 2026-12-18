import { createContext, createElement } from 'react';

import { useRequiredContext } from '../../../lib/use-required-context';

import { toast } from '../toast-element';
import { toDefaultDurationAttribute, toMaxVisibleAttribute } from '../toast-rules';

import type { ReactElement, ReactNode } from 'react';
import type { ToastApi, ToastPosition } from '../toast-element';

export type {
  ToastAction,
  ToastApi,
  ToastHandle,
  ToastOptions,
  ToastPosition,
  ToastShortcutOptions,
  ToastType,
} from '../toast-element';

export interface ToastProviderProps {
  children: ReactNode;
  maxVisible?: number;
  defaultDuration?: number | null;
  position?: ToastPosition;
}

// The toast API works without React; the context only lets useToast() catch a missing provider.
const ToastContext = createContext<ToastApi | null>(null);

/**
 * React layer for `<artui-toaster>`. Renders the app, then the page's one
 * toaster with these props as attributes. All behaviour lives in the element.
 */
export function ToastProvider({
  children,
  maxVisible,
  defaultDuration,
  position,
}: ToastProviderProps): ReactElement {
  return (
    <ToastContext.Provider value={toast}>
      {children}
      {createElement('artui-toaster', {
        position,
        'max-visible': toMaxVisibleAttribute(maxVisible),
        'default-duration': toDefaultDurationAttribute(defaultDuration),
      })}
    </ToastContext.Provider>
  );
}

/** Returns the `toast` API. Throws outside `<ToastProvider>`. */
export function useToast(): ToastApi {
  return useRequiredContext(ToastContext, '[artui] useToast() must be called inside <ToastProvider>.');
}
