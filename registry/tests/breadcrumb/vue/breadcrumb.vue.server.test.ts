// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Breadcrumb from '../../../components/breadcrumb/vue/breadcrumb.vue';
import BreadcrumbItem from '../../../components/breadcrumb/vue/breadcrumb-item.vue';

describe('Breadcrumb (Vue) on the server', () => {
  it('renders the landmark, the list and the links into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Breadcrumb, { 'aria-label': 'Breadcrumb', collapse: true }, () => [
          h(BreadcrumbItem, { href: '/', label: 'Home' }),
          h(BreadcrumbItem, { href: '/guides', label: 'Guides', current: true }),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-breadcrumb collapse><nav aria-label="Breadcrumb"><ol><!--[-->' +
        '<li><a href="/">Home</a></li>' +
        '<li><a href="/guides" aria-current="page">Guides</a></li>' +
        '<!--]--></ol></nav></artui-breadcrumb>',
    );
  });
});
