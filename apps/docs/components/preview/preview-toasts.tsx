'use client';

import type { ToastHandle, ToastOptions } from '@artui/registry';
import { toast } from '@artui/registry';
import { useEffect } from 'react';

export const PREVIEW_TOAST_EVENT = 'artui-preview-toast';

/** What a preview frame hands to the docs page: the toast and the settings of its toaster. */
export interface PreviewToastDetail {
  options: ToastOptions;
  attributes: Record<string, string | null>;
  handle?: ToastHandle;
}

/**
 * Shows the toasts of the preview frames on the docs page itself, where a real page shows
 * them: a frame is only as big as its demo. The frames send them (preview-runtime.tsx).
 */
export function PreviewToasts() {
  useEffect(() => {
    function handleToast(event: Event) {
      const { detail } = event as CustomEvent<PreviewToastDetail>;
      const toaster =
        document.querySelector('artui-toaster') ??
        document.body.appendChild(document.createElement('artui-toaster'));
      for (const [name, value] of Object.entries(detail.attributes)) {
        if (value === null) toaster.removeAttribute(name);
        else toaster.setAttribute(name, value);
      }
      detail.handle = toast.show(detail.options);
    }
    document.addEventListener(PREVIEW_TOAST_EVENT, handleToast);
    return () => document.removeEventListener(PREVIEW_TOAST_EVENT, handleToast);
  }, []);

  return null;
}
