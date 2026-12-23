// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. This also proves the element module imports cleanly without
// a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Field from '../../../components/field/vue/field.vue';
import NumberField from '../../../components/number-field/vue/number-field.vue';

import type { FieldControlAttributes } from '../../../components/field/vue/field.vue';

describe('NumberField (Vue) on the server', () => {
  it('renders a labelled input that submits without script', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          Field,
          { id: 'qty', label: 'Quantity' },
          { default: ({ control }: { control: FieldControlAttributes }) => h(NumberField, { ...control, name: 'quantity', min: 1, defaultValue: 2 }) },
        ),
      ),
    );

    expect(html).toBe(
      '<artui-field data-artui-hydrating><label id="v-0-label" for="qty" class="artui-field-label">Quantity</label><!--v-if--><p id="v-0-error" class="artui-field-error" data-artui-error-message></p><!--[--><artui-number-field min="1"><!--v-if--><input aria-invalid="false" name="quantity" data-allow-mismatch="attribute" id="qty" type="text" inputmode="numeric" autocomplete="off" value="2" aria-labelledby="v-0-label"><!--v-if--><!--v-if--></artui-number-field><!--]--></artui-field>',
    );
  });

  it('renders the unit and step buttons, described by the hint and error of the Field', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          Field,
          { id: 'w', label: 'Weight', hint: 'In kilograms.', error: 'Too heavy.' },
          {
            default: ({ control }: { control: FieldControlAttributes }) =>
              h(NumberField, { ...control, unit: 'kg', step: 0.5, modelValue: 30, stepButtons: true }),
          },
        ),
      ),
    );

    expect(html).toBe(
      '<artui-field error="Too heavy." data-artui-hydrating><label id="v-0-label" for="w" class="artui-field-label">Weight</label><p id="v-0-hint" class="artui-field-hint" data-artui-hint>In kilograms.</p><p id="v-0-error" class="artui-field-error" data-artui-error-message>Too heavy.</p><!--[--><artui-number-field step="0.5" value="30"><button id="v-1-decrement" type="button" tabindex="-1" aria-controls="w" data-artui-decrement data-allow-mismatch="attribute" aria-label="Decrease" aria-labelledby="v-1-decrement v-0-label"><svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8h10"></path></svg></button><input aria-invalid="true" data-allow-mismatch="attribute" id="w" type="text" autocomplete="off" value="30" aria-labelledby="v-0-label" aria-describedby="v-0-hint v-0-error"><span id="v-1-unit" aria-hidden="true" data-artui-unit>kg</span><button id="v-1-increment" type="button" tabindex="-1" aria-controls="w" data-artui-increment data-allow-mismatch="attribute" aria-label="Increase" aria-labelledby="v-1-increment v-0-label"><svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8h10M8 3v10"></path></svg></button></artui-number-field><!--]--></artui-field>',
    );
  });
});
