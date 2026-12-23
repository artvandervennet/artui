// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Card from '../../../components/card/vue/card.vue';
import CardLink from '../../../components/card/vue/card-link.vue';

describe('Card (Vue) on the server', () => {
  it('renders the card and its link into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Card, { class: 'project' }, () => [
          h('h3', null, h(CardLink, { href: '/work/solid-notes', target: '_blank' }, () => 'Solid notes')),
          h('p', null, 'A notes app.'),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-card class="project"><!--[--><h3><a href="/work/solid-notes" data-card-link target="_blank"><!--[-->Solid notes<!--]--></a></h3><p>A notes app.</p><!--]--></artui-card>',
    );
  });
});
