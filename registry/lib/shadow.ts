/** Shadow roots for artui elements: one that keeps showing the light children, and styles inside it. */

const sheets = new Map<string, CSSStyleSheet>();

/**
 * Gives a light-DOM host a shadow root that shows its children unchanged and
 * returns it, so the element can keep nodes of its own next to the slot.
 */
export function attachSlottedShadow(host: HTMLElement): ShadowRoot {
  if (host.shadowRoot) return host.shadowRoot;
  const root = host.attachShadow({ mode: 'open' });
  root.append(document.createElement('slot'));
  return root;
}

/**
 * Styles a shadow root with `cssText`, which page stylesheets cannot reach.
 * Every root with the same text shares one stylesheet object.
 */
export function adoptStyles(root: ShadowRoot, cssText: string): void {
  let sheet = sheets.get(cssText);
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(cssText);
    sheets.set(cssText, sheet);
  }
  root.adoptedStyleSheets = [sheet];
}
