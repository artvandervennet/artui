// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Rendering here also proves the element module imports cleanly
// without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import RadioGroup from '../../../components/radio-group/vue/radio-group.vue';
import RadioGroupOption from '../../../components/radio-group/vue/radio-group-option.vue';

function render(props: { name?: string; defaultValue?: string; error?: string }): Promise<string> {
  return renderToString(
    createSSRApp(() =>
      h(RadioGroup, { legend: 'Delivery', ...props }, () => [
        h(RadioGroupOption, { value: 'standard', description: '3 to 5 working days' }, () => 'Standard'),
        h(RadioGroupOption, { value: 'express' }, () => 'Express'),
      ]),
    ),
  );
}

describe('RadioGroup (Vue) on the server', () => {
  it('renders the fieldset, the legend and the checked radio', async () => {
    const html = await render({ name: 'delivery', defaultValue: 'express' });

    expect(html).toContain(
      '<label class="artui-radio-group-option"><input type="radio" name="delivery" value="express" checked aria-invalid="false" data-allow-mismatch="attribute"><span id="v-2-label" class="artui-radio-group-label"><!--[-->Express<!--]--></span><!----></label>',
    );
  });

  it('wires the description of an option', async () => {
    const html = await render({ name: 'delivery' });

    expect(html).toContain(
      'aria-invalid="false" aria-labelledby="v-1-label" aria-describedby="v-1-description" data-allow-mismatch="attribute">',
    );
  });

  it('renders a server error visible and linked', async () => {
    const html = await render({ error: 'Choose how we deliver.' });

    expect(html).toContain(
      '<artui-radio-group value error="Choose how we deliver." data-allow-mismatch="attribute"><fieldset data-allow-mismatch="attribute" aria-describedby="v-0-error"><legend class="artui-radio-group-legend">Delivery</legend><!--v-if--><p id="v-0-error" class="artui-radio-group-error" data-artui-error-message>Choose how we deliver.</p>',
    );
  });
});
