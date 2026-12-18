// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Image from '../../../components/image/vue/image.vue';

describe('Image (Vue) on the server', () => {
  it('renders the img into the server HTML', async () => {
    const html = await renderToString(createSSRApp(() => h(Image, { src: '/x.jpg', alt: 'A team photo from May 2026' })));

    expect(html).toBe('<artui-image><img src="/x.jpg" alt="A team photo from May 2026" loading="lazy"></artui-image>');
  });

  it('renders a decorative img into the server HTML', async () => {
    const html = await renderToString(createSSRApp(() => h(Image, { src: '/x.jpg', decorative: true })));

    expect(html).toBe('<artui-image decorative><img src="/x.jpg" alt role="presentation" loading="lazy"></artui-image>');
  });
});
