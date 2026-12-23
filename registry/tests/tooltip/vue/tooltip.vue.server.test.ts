// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build. This also proves the element
// module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Tooltip from '../../../components/tooltip/vue/tooltip.vue';

describe('Tooltip (Vue) on the server', () => {
  it('renders the control with its name and the tooltip into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Tooltip, { kind: 'label', text: 'Bold', id: 'bold-tip' }, { default: () =>
          h('button', { type: 'button' }, [h('svg', { 'aria-hidden': 'true' })]), }),
      ),
    );

    expect(html).toBe(
      '<artui-tooltip kind="label"><!--[--><button type="button" aria-labelledby="bold-tip"><svg aria-hidden="true"></svg></button><!--]--><span popover="manual" id="bold-tip" role="tooltip" class="artui-tooltip">Bold</span></artui-tooltip>',
    );
  });

  it('describes the control in the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Tooltip, { kind: 'description', text: 'Saves a draft', id: 'save-tip' }, { default: () =>
          h('button', { type: 'button', 'aria-describedby': 'save-hint' }, 'Save'), }),
      ),
    );

    expect(html).toContain('<button type="button" aria-describedby="save-hint save-tip">Save</button>');
  });
});
