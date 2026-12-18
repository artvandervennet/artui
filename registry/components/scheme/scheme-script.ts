/**
 * The schemes `<artui-scheme>` switches between, and the inline script that
 * applies a remembered one before the first paint. This file imports nothing,
 * so a server config (`nuxt.config.ts`, a Next.js layout) can import it.
 */

export const SCHEMES = ['auto', 'light', 'dark'] as const;

/** `auto` follows the visitor's system; `light` and `dark` pin one scheme. */
export type SchemeValue = (typeof SCHEMES)[number];

/** The attribute on `<html>` that holds the scheme. */
export const DEFAULT_SCHEME_ATTRIBUTE = 'data-scheme';

/** The localStorage key a remembered scheme is kept under. */
export const DEFAULT_SCHEME_STORAGE_KEY = 'artui-scheme';

export interface SchemeScriptOptions {
  /** Attribute on `<html>`; the same as the element's `attribute`. Default `data-scheme`. */
  attribute?: string;
  /** localStorage key; the same as the element's `storage-key`. Default `artui-scheme`. */
  storageKey?: string;
}

export function isScheme(value: unknown): value is SchemeValue {
  return (SCHEMES as readonly unknown[]).includes(value);
}

/** What `<meta name="color-scheme">` says for `scheme`: both schemes for auto. */
export function getColorSchemeContent(scheme: SchemeValue): string {
  return scheme === 'auto' ? 'light dark' : scheme;
}

/**
 * The text of an inline `<script>` for `<head>`, placed after
 * `<meta name="color-scheme">` and before the stylesheets. It writes the
 * remembered scheme to `<html>` and the meta before the page paints, so the
 * page never flashes the other scheme. A value that is not a scheme, or
 * storage that throws, leaves the page as the server sent it.
 */
export function getSchemeScript(options: SchemeScriptOptions = {}): string {
  const attribute = toScriptLiteral(options.attribute ?? DEFAULT_SCHEME_ATTRIBUTE);
  const storageKey = toScriptLiteral(options.storageKey ?? DEFAULT_SCHEME_STORAGE_KEY);
  return `(() => { try { const s = localStorage.getItem(${storageKey}); if (s !== 'auto' && s !== 'light' && s !== 'dark') return; document.documentElement.setAttribute(${attribute}, s); const m = document.querySelector('meta[name="color-scheme"]'); if (m) m.setAttribute('content', s === 'auto' ? 'light dark' : s); } catch {} })();`;
}

/** `getSchemeScript()` with the default attribute and storage key. */
export const SCHEME_SCRIPT = getSchemeScript();

// A `</script>` inside the string would end the inline script early.
function toScriptLiteral(value: string): string {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}
