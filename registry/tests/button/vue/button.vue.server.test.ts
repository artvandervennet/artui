// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import ButtonGroupItem from '../../../components/button/vue/button-group-item.vue';
import ButtonGroup from '../../../components/button/vue/button-group.vue';
import Button from '../../../components/button/vue/button.vue';

describe('Button (Vue) on the server', () => {
  it('renders the host and the button into the server HTML', async () => {
    const html = await renderToString(createSSRApp(() => h(Button, { label: 'Save' })));

    expect(html).toBe(
      '<artui-button><button type="button" class="artui-button"><!--v-if--><!--v-if--><!--[-->Save<!--]--></button><!--v-if--></artui-button>',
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
        '<span class="artui-button-icon" data-artui-icon aria-hidden="true"><!--[--><svg></svg><!--]--></span><!--v-if--><!--v-if--></button><!--v-if--></artui-button>',
    );
  });

  it('renders a focusable disabled button with aria-disabled instead of disabled', async () => {
    const html = await renderToString(
      createSSRApp(() => h(Button, { label: 'Save', type: 'submit', disabled: true, focusableWhenDisabled: true })),
    );

    expect(html).toBe(
      '<artui-button><button type="submit" class="artui-button" aria-disabled="true"><!--v-if--><!--v-if--><!--[-->Save<!--]--></button><!--v-if--></artui-button>',
    );
  });

  it('renders a released toggle button with aria-pressed="false", so it reads as one before the script runs', async () => {
    const html = await renderToString(createSSRApp(() => h(Button, { label: 'Like', pressed: false })));

    expect(html).toBe(
      '<artui-button controlled><button type="button" class="artui-button" aria-pressed="false"><!--v-if--><!--v-if--><!--[-->Like<!--]--></button><!--v-if--></artui-button>',
    );
  });

  it('renders a pressed, pending icon toggle button with its count', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          Button,
          { 'aria-label': 'Like', pressed: true, pending: true, count: 12, countLabel: 'likes', rollbackMessage: 'Not saved' },
          { icon: () => h('svg'), 'pressed-icon': () => h('svg') },
        ),
      ),
    );

    expect(html).toBe(
      '<artui-button controlled pressed pending rollback-message="Not saved">' +
        '<button type="button" class="artui-button" aria-pressed="true" aria-busy="true" aria-describedby="v-0-count" aria-label="Like">' +
        '<span class="artui-button-icon" data-artui-icon="unpressed" aria-hidden="true"><!--[--><svg></svg><!--]--></span>' +
        '<span class="artui-button-icon" data-artui-icon="pressed" aria-hidden="true"><!--[--><svg></svg><!--]--></span><!--v-if--></button>' +
        '<span id="v-0-count" class="artui-button-count" data-artui-count>12 <span class="artui-button-count-label">likes</span></span></artui-button>',
    );
  });

  it('renders a named group with its items pressed from the value', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(ButtonGroup, { type: 'single', 'aria-label': 'Text alignment', modelValue: 'left' }, () => [
          h(ButtonGroupItem, { value: 'left', label: 'Left' }),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-button-group role="group" type="single" controlled aria-label="Text alignment"><!--[-->' +
        '<artui-button controlled pressed value="left"><button type="button" class="artui-button" aria-pressed="true"><!--v-if--><!--v-if--><!--[-->Left<!--]--></button><!--v-if--></artui-button>' +
        '<!--]--></artui-button-group>',
    );
  });
});
