import { createElement } from 'react';

import '../image-element';

import type { ImgHTMLAttributes, ReactElement } from 'react';
import type { SafeAlt } from '../image-element';

type BaseImgProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'alt' | 'role'>;

type DecorativeProps = BaseImgProps & {
  decorative: true;
  alt?: never;
};

type AccessibleProps<T extends string> = BaseImgProps & {
  decorative?: false;
  alt: SafeAlt<T>;
};

export type ImageProps<T extends string> = DecorativeProps | AccessibleProps<T>;

/**
 * React layer for `<artui-image>`. It renders the `<img>` inside the element,
 * so the image is in the server HTML, and turns the element's rules into
 * compile errors: alt is required, placeholders are rejected, and `alt` and
 * `decorative` exclude each other.
 */
export function Image<const T extends string>(props: ImageProps<T>): ReactElement {
  const { decorative, alt, loading, ...imgProps } = props as BaseImgProps & {
    decorative?: boolean;
    alt?: string;
  };

  // The img is rendered complete, so the element has nothing left to change
  // on it after hydration.
  const img = decorative ? (
    <img {...imgProps} alt="" role="presentation" loading={loading ?? 'lazy'} />
  ) : (
    <img {...imgProps} alt={alt} loading={loading ?? 'lazy'} />
  );

  return createElement('artui-image', decorative ? { decorative: '' } : null, img);
}
