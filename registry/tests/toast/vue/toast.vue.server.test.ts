// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Toaster from '../../../components/toast/vue/toaster.vue';

describe('Toaster (Vue) on the server', () => {
  it('renders the toaster with its props as attributes into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() => [
        h('span', 'app'),
        h(Toaster, { position: 'bottom-right', maxVisible: 3, defaultDuration: null }),
      ]),
    );

    expect(html).toBe(
      '<!--[--><span>app</span><artui-toaster position="bottom-right" max-visible="3" default-duration="none"></artui-toaster><!--]-->',
    );
  });

  it('renders a bare toaster when no prop is set', async () => {
    const html = await renderToString(createSSRApp(() => h(Toaster)));

    expect(html).toBe('<artui-toaster></artui-toaster>');
  });
});
