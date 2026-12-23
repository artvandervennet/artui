// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Popover from '../../../components/popover/vue/popover.vue';
import PopoverTrigger from '../../../components/popover/vue/popover-trigger.vue';

describe('Popover (Vue) on the server', () => {
  it('renders the trigger and a plain panel into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() => [
        h(PopoverTrigger, { controls: 'delivery' }, () => 'Delivery'),
        h(Popover, { id: 'delivery', placement: 'top' }, () => 'Delivered on Tuesday.'),
      ]),
    );

    expect(html).toBe(
      '<!--[--><button type="button" aria-controls="delivery" commandfor="delivery" command="toggle-popover" data-allow-mismatch="attribute"><!--[-->Delivery<!--]--></button>' +
        '<artui-popover placement="top"><div popover="auto" id="delivery" class="artui-popover"><!--[-->Delivered on Tuesday.<!--]--></div></artui-popover><!--]-->',
    );
  });

  it('renders a dialog panel as a named <dialog popover> with a close button', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Popover, { id: 'gift', role: 'dialog', 'aria-label': 'Add a gift' }, () => h('input', { 'aria-label': 'What' })),
      ),
    );

    expect(html).toBe(
      '<artui-popover><dialog popover="auto" aria-label="Add a gift" id="gift" class="artui-popover">' +
        '<!--[--><input aria-label="What"><!--]-->' +
        '<button type="button" class="artui-popover-close" aria-label="Close" commandfor="gift" command="hide-popover">' +
        '<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<line x1="4" y1="4" x2="16" y2="16"></line><line x1="16" y1="4" x2="4" y2="16"></line></svg></button></dialog></artui-popover>',
    );
  });

  it('renders open on the host of an open popover', async () => {
    const html = await renderToString(createSSRApp(() => h(Popover, { id: 'delivery', open: true }, () => 'Text')));

    expect(html.startsWith('<artui-popover open>')).toBe(true);
  });
});
