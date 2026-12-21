// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. This also proves the element module imports cleanly without
// a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import NumberField from '../../../components/number-field/vue/number-field.vue';

describe('NumberField (Vue) on the server', () => {
  it('renders a labelled input that submits without script', async () => {
    const html = await renderToString(
      createSSRApp(() => h(NumberField, { id: 'qty', label: 'Quantity', name: 'quantity', min: 1, defaultValue: 2 })),
    );

    expect(html).toBe(
      '<artui-number-field min="1"><label id="v-0-label" for="qty">Quantity</label><!--v-if--><p id="v-0-error" data-artui-error-message></p><!--v-if--><input name="quantity" data-allow-mismatch="attribute" id="qty" type="text" inputmode="numeric" autocomplete="off" value="2" aria-invalid="false"><!--v-if--><!--v-if--></artui-number-field>',
    );
  });

  it('renders the hint, error, unit and step buttons', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(NumberField, {
          id: 'w',
          label: 'Weight',
          hint: 'In kilograms.',
          error: 'Too heavy.',
          unit: 'kg',
          step: 0.5,
          modelValue: 30,
          stepButtons: true,
        }),
      ),
    );

    expect(html).toBe(
      '<artui-number-field step="0.5" error="Too heavy." value="30"><label id="v-0-label" for="w">Weight</label><p id="v-0-hint" data-artui-hint>In kilograms.</p><p id="v-0-error" data-artui-error-message>Too heavy.</p><button id="v-0-decrement" type="button" tabindex="-1" aria-controls="w" data-artui-decrement data-allow-mismatch="attribute" aria-label="Decrease" aria-labelledby="v-0-decrement v-0-label"><svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8h10"></path></svg></button><input data-allow-mismatch="attribute" id="w" type="text" autocomplete="off" value="30" aria-describedby="v-0-hint v-0-error" aria-invalid="true"><span id="v-0-unit" aria-hidden="true" data-artui-unit>kg</span><button id="v-0-increment" type="button" tabindex="-1" aria-controls="w" data-artui-increment data-allow-mismatch="attribute" aria-label="Increase" aria-labelledby="v-0-increment v-0-label"><svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8h10M8 3v10"></path></svg></button></artui-number-field>',
    );
  });
});
