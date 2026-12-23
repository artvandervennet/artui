// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import SkipLink from '../../../components/skip-link/vue/skip-link.vue';

describe('SkipLink (Vue) on the server', () => {
  it('renders the link into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() => h(SkipLink, { href: '#main', label: 'Skip to main content', class: 'skip' })),
    );

    expect(html).toBe('<artui-skip-link><a class="skip" href="#main">Skip to main content</a></artui-skip-link>');
  });
});
