// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Meter from '../../../components/meter/vue/meter.vue';

describe('Meter (Vue) on the server', () => {
  it('renders the label, the meter and the value text into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Meter, { id: 'disk', label: 'Disk used', value: 80, max: 100, low: 70, high: 90, optimum: 20, valueText: 'Almost full' }),
      ),
    );

    expect(html).toBe(
      '<artui-meter><label for="disk" class="artui-meter-label">Disk used</label><meter id="disk" max="100" low="70" high="90" optimum="20" value="80" aria-valuetext="Almost full"></meter><span data-artui-value aria-hidden="true">Almost full</span></artui-meter>',
    );
  });

  it('renders a meter named by aria-label without a value text', async () => {
    const html = await renderToString(createSSRApp(() => h(Meter, { id: 'battery', 'aria-label': 'Battery', value: 0.6 })));

    expect(html).toBe(
      '<artui-meter><!--v-if--><meter id="battery" value="0.6" aria-label="Battery"></meter><!--v-if--></artui-meter>',
    );
  });
});
