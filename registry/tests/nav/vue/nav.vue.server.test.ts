// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Nav from '../../../components/nav/vue/nav.vue';
import NavItem from '../../../components/nav/vue/nav-item.vue';
import NavLinks from '../../../components/nav/vue/nav-links.vue';
import NavToggle from '../../../components/nav/vue/nav-toggle.vue';

describe('Nav (Vue) on the server', () => {
  it('renders the landmark, the toggle before the links, and the links into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Nav, { 'aria-label': 'Main', spy: true }, () => [
          h(NavToggle),
          h(NavLinks, () => [
            h(NavItem, () => h('a', { href: '#about' }, 'About')),
            h(NavItem, { fold: true }, () => h('button', { type: 'button' }, 'Log out')),
          ]),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-nav spy><nav aria-label="Main"><!--[-->' +
        '<button type="button" commandfor="v-0-links" command="--toggle" aria-controls="v-0-links" aria-expanded="false"><!--[-->Menu<!--]--></button>' +
        '<ul id="v-0-links"><!--[--><li><!--[--><a href="#about">About</a><!--]--></li>' +
        '<li data-fold><!--[--><button type="button">Log out</button><!--]--></li><!--]--></ul>' +
        '<!--]--></nav></artui-nav>',
    );
  });
});
