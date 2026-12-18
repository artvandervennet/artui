// Gesso's components are native custom elements. This tells TypeScript the tags exist.
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type GessoElement = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  [attribute: string]: unknown;
};

declare module 'react' {
  // <art-header> reads fold on a child in its actions slot: on a small screen it moves that
  // child into the menu.
  interface HTMLAttributes<T> {
    fold?: '';
  }

  namespace JSX {
    interface IntrinsicElements {
      'art-header': GessoElement;
      'art-button': GessoElement;
      'art-stroke': GessoElement;
      'art-drip': GessoElement;
      'art-signature': GessoElement;
      'art-tape': GessoElement;
      'art-canvas': GessoElement;
      'art-scheme': GessoElement;
    }
  }
}
