// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Switch from '../../../components/switch/vue/switch.vue';

describe('Switch (Vue) on the server', () => {
  it('renders the label and the input into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() => h(Switch, { id: 'sw', label: 'Notifications', name: 'alerts', modelValue: true })),
    );

    expect(html).toBe(
      '<artui-switch><label for="sw" class="artui-switch-label">Notifications</label><input name="alerts" checked id="sw" type="checkbox" role="switch"></artui-switch>',
    );
  });

  it('renders the pending state and the state text', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Switch, { id: 'sw', 'aria-label': 'Wifi', pending: true, disabled: true, stateText: { on: 'Aan', off: 'Uit' } }),
      ),
    );

    expect(html).toBe(
      '<artui-switch state-text text-on="Aan" text-off="Uit"><!--v-if--><input id="sw" type="checkbox" role="switch" disabled aria-label="Wifi" aria-busy="true"></artui-switch>',
    );
  });
});
