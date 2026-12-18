// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Slider from '../../../components/slider/vue/slider.vue';

describe('Slider (Vue) on the server', () => {
  it('renders a range with its value labels into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Slider, {
          min: 0,
          max: 1000,
          step: 10,
          defaultValue: [100, 750],
          'aria-label': 'Price range',
          showValues: true,
          formatValue: (v) => `€${v}`,
          thumbs: [{ 'aria-label': 'Minimum price' }, { 'aria-label': 'Maximum price' }],
        }),
      ),
    );

    expect(html).toBe(
      '<artui-slider orientation="horizontal" show-values min-label="€0" max-label="€1000" role="group" aria-label="Price range" style="--artui-slider-start:0.1;--artui-slider-end:0.75;">' +
        '<!--[--><input type="range" min="0" max="1000" step="10" aria-orientation="horizontal" aria-valuetext="€100" aria-label="Minimum price" value="100">' +
        '<input type="range" min="0" max="1000" step="10" aria-orientation="horizontal" aria-valuetext="€750" aria-label="Maximum price" value="750"><!--]--></artui-slider>',
    );
  });

  it('renders a bound, vertical, disabled single thumb into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Slider, {
          min: 0,
          max: 100,
          modelValue: 40,
          'aria-label': 'Volume',
          orientation: 'vertical',
          disabled: true,
          'onUpdate:modelValue': () => {},
        }),
      ),
    );

    expect(html).toBe(
      '<artui-slider value="40" orientation="vertical" disabled style="--artui-slider-start:0;--artui-slider-end:0.4;">' +
        '<!--[--><input type="range" min="0" max="100" step="1" disabled aria-orientation="vertical" aria-label="Volume" value="40"><!--]--></artui-slider>',
    );
  });

  it('renders no disabled attribute on the host or the inputs when disabled is false', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Slider, {
          min: 0,
          max: 100,
          disabled: false,
          'aria-label': 'Range',
          thumbs: [{ 'aria-label': 'Min' }, { 'aria-label': 'Max' }],
        }),
      ),
    );

    expect(html).not.toContain('disabled');
  });
});
