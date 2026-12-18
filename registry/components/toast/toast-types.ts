/** The public types of the `toast` API and `<artui-toaster>`. */

import type { AccessibleText } from '../../lib/a11y-types';

export type ToastType = 'info' | 'success' | 'warning' | 'error';

export type ToastPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export interface ToastAction<L extends string = string> {
  label: AccessibleText<L>;
  onAction: () => void;
}

export interface ToastOptions<T extends string = string, L extends string = string> {
  title: AccessibleText<T>;
  description?: string;
  type?: ToastType;
  duration?: number | null;
  action?: ToastAction<L>;
}

export interface ToastHandle {
  id: string;
  dismiss: () => void;
  done: Promise<void>;
}

export interface ToastShortcutOptions<L extends string = string> {
  description?: string;
  duration?: number | null;
  action?: ToastAction<L>;
}

export interface ToastApi {
  show: <T extends string, L extends string>(opts: ToastOptions<T, L>) => ToastHandle;
  success: <T extends string, L extends string>(title: AccessibleText<T>, opts?: ToastShortcutOptions<L>) => ToastHandle;
  error: <T extends string, L extends string>(title: AccessibleText<T>, opts?: ToastShortcutOptions<L>) => ToastHandle;
  warning: <T extends string, L extends string>(title: AccessibleText<T>, opts?: ToastShortcutOptions<L>) => ToastHandle;
  info: <T extends string, L extends string>(title: AccessibleText<T>, opts?: ToastShortcutOptions<L>) => ToastHandle;
}
