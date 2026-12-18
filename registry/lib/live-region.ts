/** Screen-reader announcements for elements that change without moving focus. */

import { createElement } from './dom';
import { VISUALLY_HIDDEN } from './visually-hidden';

export interface LiveRegion {
  announce(message: string): void;
}

/**
 * Appends a visually hidden live region to `parent` and returns a handle to
 * announce through it. Pass a shadow root so the node never becomes a
 * light-DOM child of markup a framework rendered.
 */
export function createLiveRegion(
  parent: ShadowRoot | Element,
  politeness: 'polite' | 'assertive' = 'polite',
): LiveRegion {
  const region = createElement('div', {
    role: politeness === 'assertive' ? 'alert' : 'status',
    'aria-live': politeness,
    'aria-atomic': 'true',
    style: VISUALLY_HIDDEN,
  });
  parent.append(region);

  return {
    announce(message) {
      // Clearing first makes a repeated identical message announce again.
      region.textContent = '';
      queueMicrotask(() => {
        region.textContent = message;
      });
    },
  };
}
