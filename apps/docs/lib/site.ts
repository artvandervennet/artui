/** Where the site is served. Canonical links, the sitemap and social cards are built from it. */
export const SITE_URL = 'https://artui.vandervennet.art';

export const SITE_NAME = 'Artui';

export const SITE_DESCRIPTION =
  'Accessible components as custom elements for HTML, React, Vue, Svelte and Angular. A CLI copies the source into your repo; misuse fails the build or turns red.';

export const SITE_IMAGE_ALT = 'Artui: inaccessibility is a compile error.';

export const GITHUB_URL = 'https://github.com/artvandervennet/artui';

/**
 * Serialises structured data for a <script type="application/ld+json">. The `<` escape keeps a
 * page title that contains a tag from closing the script element.
 */
export function toJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c');
}
