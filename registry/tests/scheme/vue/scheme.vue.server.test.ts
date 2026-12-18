// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. This also proves the element module imports cleanly without
// a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Scheme from '../../../components/scheme/vue/scheme.vue';
import SchemeChoice from '../../../components/scheme/vue/scheme-choice.vue';

describe('Scheme (Vue) on the server', () => {
  it('renders the complete button into the server HTML', async () => {
    const html = await renderToString(createSSRApp(() => h(Scheme, { remember: true, storageKey: 'site-scheme' })));

    expect(html).toBe(
      '<artui-scheme remember storage-key="site-scheme"><button type="button" class="artui-scheme-button">' +
        '<span class="artui-scheme-indicator" aria-hidden="true"></span>' +
        '<!--[--><span class="artui-scheme-name" data-artui-when="auto">System</span>' +
        '<span class="artui-scheme-name" data-artui-when="light">Light</span>' +
        '<span class="artui-scheme-name" data-artui-when="dark">Dark</span><!--]--></button></artui-scheme>',
    );
  });

  it('renders the fieldset with three unchecked radios into the server HTML', async () => {
    const html = await renderToString(createSSRApp(() => h(SchemeChoice, { legend: 'Colour scheme' })));

    expect(html).toBe(
      '<artui-scheme><fieldset class="artui-scheme-choice"><legend class="artui-scheme-legend">Colour scheme</legend>' +
        '<!--[--><label class="artui-scheme-option"><input type="radio" name="v-0-scheme" value="auto">System</label>' +
        '<label class="artui-scheme-option"><input type="radio" name="v-0-scheme" value="light">Light</label>' +
        '<label class="artui-scheme-option"><input type="radio" name="v-0-scheme" value="dark">Dark</label><!--]-->' +
        '</fieldset></artui-scheme>',
    );
  });
});
