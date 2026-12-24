// Gesso's scripts are plain JavaScript without types of their own.
declare module '@vandervennet/gesso/components/header.js' {
  /** Paints a sticky `.header` as the page scrolls under it. Returns the function that stops it. */
  export function paintHeader(header: HTMLElement, options?: { nodrip?: boolean }): () => void;
}
