// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Toolbar from '../../../components/toolbar/vue/toolbar.vue';
import ToolbarGroup from '../../../components/toolbar/vue/toolbar-group.vue';
import ToolbarSeparator from '../../../components/toolbar/vue/toolbar-separator.vue';

describe('Toolbar (Vue) on the server', () => {
  it('renders the host, a group and a separator into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Toolbar, { 'aria-label': 'Formatting' }, () => [
          h(ToolbarGroup, { 'aria-label': 'Style' }, () => h('button', { type: 'button' }, 'Bold')),
          h(ToolbarSeparator),
          h('button', { type: 'button' }, 'Copy'),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-toolbar role="toolbar" aria-orientation="horizontal" aria-label="Formatting" data-artui-hydrating><!--[--><div role="group" aria-label="Style"><!--[--><button type="button">Bold</button><!--]--></div><div role="separator" aria-orientation="vertical"></div><button type="button">Copy</button><!--]--></artui-toolbar>',
    );
  });

  it('renders a vertical toolbar with a horizontal separator', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Toolbar, { 'aria-labelledby': 'tools', orientation: 'vertical' }, () => [h('button', { type: 'button' }, 'Pen'), h(ToolbarSeparator)]),
      ),
    );

    expect(html).toBe(
      '<artui-toolbar role="toolbar" orientation="vertical" aria-orientation="vertical" aria-labelledby="tools" data-artui-hydrating><!--[--><button type="button">Pen</button><div role="separator" aria-orientation="horizontal"></div><!--]--></artui-toolbar>',
    );
  });
});
