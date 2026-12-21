// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Button from '../../../components/button/vue/button.vue';

describe('Button (Vue) on the server', () => {
  it('renders the host and the button into the server HTML', async () => {
    const html = await renderToString(createSSRApp(() => h(Button, { label: 'Save' })));

    expect(html).toBe(
      '<artui-button><button type="button" class="artui-button"><!--v-if--><!--[-->Save<!--]--></button></artui-button>',
    );
  });

  it('renders a pending icon button named by aria-label', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Button, { 'aria-label': 'Delete list', pending: true, pendingLabel: 'Deleting' }, { icon: () => h('svg') }),
      ),
    );

    expect(html).toBe(
      '<artui-button pending pending-label="Deleting">' +
        '<button type="button" class="artui-button" aria-disabled="true" aria-label="Delete list">' +
        '<span class="artui-button-icon" data-artui-icon aria-hidden="true"><!--[--><svg></svg><!--]--></span><!--v-if--></button></artui-button>',
    );
  });

  it('renders a focusable disabled button with aria-disabled instead of disabled', async () => {
    const html = await renderToString(
      createSSRApp(() => h(Button, { label: 'Save', type: 'submit', disabled: true, focusableWhenDisabled: true })),
    );

    expect(html).toBe(
      '<artui-button><button type="submit" class="artui-button" aria-disabled="true"><!--v-if--><!--[-->Save<!--]--></button></artui-button>',
    );
  });
});
