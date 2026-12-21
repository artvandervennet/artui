// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element modules import cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Toggle from '../../../components/toggle/vue/toggle.vue';
import ToggleGroup from '../../../components/toggle/vue/toggle-group.vue';
import ToggleGroupItem from '../../../components/toggle/vue/toggle-group-item.vue';

describe('Toggle (Vue) on the server', () => {
  it('renders the host, the button and its state into the server HTML', async () => {
    const html = await renderToString(createSSRApp(() => h(Toggle, { label: 'Like' })));

    expect(html).toBe(
      '<artui-toggle controlled><button type="button" class="artui-toggle-button" aria-pressed="false"><!--v-if--><!--v-if--><!--[-->Like<!--]--></button><!--v-if--></artui-toggle>',
    );
  });

  it('renders a pressed, pending icon toggle with its count', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          Toggle,
          { 'aria-label': 'Like', pressed: true, pending: true, count: 12, countLabel: 'likes', rollbackMessage: 'Not saved' },
          { icon: () => h('svg'), 'pressed-icon': () => h('svg') },
        ),
      ),
    );

    expect(html).toBe(
      '<artui-toggle controlled pressed pending rollback-message="Not saved">' +
        '<button type="button" class="artui-toggle-button" aria-pressed="true" aria-busy="true" aria-describedby="v-0-count" aria-label="Like">' +
        '<span class="artui-toggle-icon" data-artui-icon="unpressed" aria-hidden="true"><!--[--><svg></svg><!--]--></span>' +
        '<span class="artui-toggle-icon" data-artui-icon="pressed" aria-hidden="true"><!--[--><svg></svg><!--]--></span><!--v-if--></button>' +
        '<span id="v-0-count" class="artui-toggle-count" data-artui-count>12 <span class="artui-toggle-count-label">likes</span></span></artui-toggle>',
    );
  });

  it('renders a named group with its items pressed from the value', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(ToggleGroup, { type: 'single', 'aria-label': 'Text alignment', modelValue: 'left' }, () => [
          h(ToggleGroupItem, { value: 'left', label: 'Left' }),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-toggle-group role="group" type="single" controlled aria-label="Text alignment"><!--[-->' +
        '<artui-toggle controlled pressed value="left"><button type="button" class="artui-toggle-button" aria-pressed="true"><!--v-if--><!--v-if--><!--[-->Left<!--]--></button><!--v-if--></artui-toggle>' +
        '<!--]--></artui-toggle-group>',
    );
  });
});
