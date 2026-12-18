import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { setAttribute } from '../../lib/dom';
import { WCAG_NON_TEXT_CONTENT } from '../../lib/wcag';

import type { Problem } from '../../lib/dev-report';

/** Alt texts that describe nothing. Read by `SafeAlt` and by the runtime check. */
export const FORBIDDEN_ALTS = ['', 'img', 'image', 'photo', 'picture', 'icon'] as const;

type ForbiddenAlt = (typeof FORBIDDEN_ALTS)[number];

/** Rejects a placeholder alt at compile time, with the reason as the type. */
export type SafeAlt<T extends string> =
  Lowercase<T> extends ForbiddenAlt
    ? `'${T}' is not meaningful alt text. Describe what the image shows`
    : T;

/**
 * `<artui-image><img src alt></artui-image>`, or with `decorative` on the
 * host for an image that carries no meaning.
 *
 * The `<img>` is ordinary page markup, so the image shows before any script
 * runs. The element makes it lazy by default, marks a decorative image as
 * presentational and, in development, reports alt text that is missing or
 * says nothing.
 */
export class ArtuiImageElement extends ArtuiElement {
  protected sync(): void {
    const img = this.querySelector('img');
    if (!img) return;

    if (!img.hasAttribute('loading')) img.setAttribute('loading', 'lazy');
    if (this.#isDecorative(img)) {
      setAttribute(img, 'alt', '');
      setAttribute(img, 'role', 'presentation');
    }
  }

  protected override validate(): Problem | null {
    const message = this.#getMisuse();
    return message === null ? null : { wcag: WCAG_NON_TEXT_CONTENT, message };
  }

  #getMisuse(): string | null {
    const images = this.querySelectorAll('img');
    const img = images[0];
    if (!img) return 'It needs an <img> inside it.';
    if (images.length > 1) return 'It wraps one image. Give each <img> its own <artui-image>.';

    const alt = img.getAttribute('alt');
    if (this.hasAttribute('decorative')) {
      return this.#isDecorative(img)
        ? null
        : 'alt and decorative are mutually exclusive. Remove one of them.';
    }
    if (alt === null) {
      return 'Alt text is missing. Describe the image, or add the decorative attribute.';
    }
    return getAltMisuse(alt);
  }

  // Alt text an author wrote wins over the flag: showing it loses nothing,
  // dropping it could hide what the image means.
  #isDecorative(img: HTMLImageElement): boolean {
    return this.hasAttribute('decorative') && (img.getAttribute('alt') ?? '') === '';
  }
}

defineElement('artui-image', ArtuiImageElement);

function getAltMisuse(alt: string): string | null {
  const value = alt.trim();
  if (value === '') return 'Alt text is empty or contains only whitespace.';
  if ((FORBIDDEN_ALTS as readonly string[]).includes(value.toLowerCase())) {
    return `'${alt}' is not meaningful alt text. Describe what the image shows.`;
  }
  return null;
}
