// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Rendering here also proves the element module imports cleanly
// without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import OptionGroup from '../../../components/option-group/vue/option-group.vue';
import OptionGroupOption from '../../../components/option-group/vue/option-group-option.vue';

function renderDelivery(props: Record<string, unknown>): Promise<string> {
  return renderToString(
    createSSRApp(() =>
      h(OptionGroup, { legend: 'Delivery', ...props }, () => [
        h(OptionGroupOption, { value: 'standard', description: '3 to 5 working days' }, () => 'Standard'),
        h(OptionGroupOption, { value: 'express' }, () => 'Express'),
      ]),
    ),
  );
}

describe('OptionGroup (Vue) on the server, without multiple', () => {
  it('renders the checked radio', async () => {
    const html = await renderDelivery({ name: 'delivery', defaultValue: 'express' });

    expect(html).toContain(
      '<label class="artui-option-group-option"><input type="radio" name="delivery" value="express" checked aria-invalid="false" data-allow-mismatch="attribute"><span id="v-2-label" class="artui-option-group-label"><!--[-->Express<!--]--></span><!----></label>',
    );
  });

  it('wires the description of an option', async () => {
    const html = await renderDelivery({ name: 'delivery' });

    expect(html).toContain(
      'aria-invalid="false" aria-labelledby="v-1-label" aria-describedby="v-1-description" data-allow-mismatch="attribute">',
    );
  });

  it('renders a server error visible and linked', async () => {
    const html = await renderDelivery({ error: 'Choose how we deliver.' });

    expect(html).toContain(
      '<artui-option-group data-allow-mismatch="attribute" data-invalid value error="Choose how we deliver."><fieldset aria-describedby="v-0-error" data-allow-mismatch="attribute"><legend class="artui-option-group-legend">Delivery</legend><!--v-if--><p id="v-0-error" class="artui-option-group-error" data-artui-error-message>Choose how we deliver.</p>',
    );
  });

  it('renders an empty validation message for a required group', async () => {
    const html = await renderDelivery({ required: true, requiredMessage: 'Choose how we deliver.' });

    expect(html).toContain(
      '<artui-option-group data-allow-mismatch="attribute" value required-message="Choose how we deliver."><fieldset data-allow-mismatch="attribute"><legend class="artui-option-group-legend">Delivery</legend><!--v-if--><!--v-if--><p id="v-0-validation" class="artui-option-group-error" data-artui-validation-message data-allow-mismatch="text"></p>',
    );
  });
});

describe('OptionGroup (Vue) on the server, with multiple', () => {
  it('renders the fieldset, the legend and the checked boxes', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(OptionGroup, { legend: 'Toppings', multiple: true, name: 'toppings', defaultValue: ['ham'] }, () => [
          h(OptionGroupOption, { value: 'cheese' }, () => 'Cheese'),
          h(OptionGroupOption, { value: 'ham', description: 'From the farm' }, () => 'Ham'),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-option-group data-allow-mismatch="attribute" multiple><fieldset data-allow-mismatch="attribute">' +
        '<legend class="artui-option-group-legend">Toppings</legend><!--v-if--><!--v-if--><!--v-if--><!--v-if--><!--[-->' +
        '<label class="artui-option-group-option"><input type="checkbox" name="toppings" value="cheese" data-allow-mismatch="attribute">' +
        '<span id="v-1-label" class="artui-option-group-label"><!--[-->Cheese<!--]--></span><!----></label>' +
        '<label class="artui-option-group-option">' +
        '<input type="checkbox" name="toppings" value="ham" checked aria-labelledby="v-2-label" aria-describedby="v-2-description" data-allow-mismatch="attribute">' +
        '<span id="v-2-label" class="artui-option-group-label"><!--[-->Ham<!--]--></span>' +
        '<span id="v-2-description" class="artui-option-group-description" data-artui-description>From the farm</span></label><!--]--></fieldset>' +
        '</artui-option-group>',
    );
  });

  it('renders the bound value, the limits, the hint and the error', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          OptionGroup,
          {
            legend: 'Toppings',
            multiple: true,
            modelValue: ['ham'],
            max: 2,
            hint: 'Choose up to 2.',
            error: 'Try again.',
            variant: 'cards',
            orientation: 'horizontal',
            minMessage: 'Kies {min}.',
          },
          () => [h(OptionGroupOption, { value: 'ham' }, () => 'Ham')],
        ),
      ),
    );

    expect(html).toBe(
      '<artui-option-group data-allow-mismatch="attribute" data-invalid multiple value="[&quot;ham&quot;]" max="2" min-message="Kies {min}." variant="cards" orientation="horizontal" error="Try again.">' +
        '<fieldset aria-describedby="v-0-hint v-0-error" data-allow-mismatch="attribute">' +
        '<legend class="artui-option-group-legend">Toppings</legend>' +
        '<p id="v-0-hint" class="artui-option-group-hint" data-artui-hint>Choose up to 2.</p>' +
        '<p id="v-0-error" class="artui-option-group-error" data-artui-error-message>Try again.</p>' +
        '<p id="v-0-validation" class="artui-option-group-error" data-artui-validation-message data-allow-mismatch="text"></p><!--v-if--><!--[-->' +
        '<label class="artui-option-group-option"><input type="checkbox" value="ham" checked aria-invalid="true" data-allow-mismatch="attribute">' +
        '<span id="v-1-label" class="artui-option-group-label"><!--[-->Ham<!--]--></span><!----></label><!--]--></fieldset></artui-option-group>',
    );
  });

  it('renders the select-all checkbox and an empty validation message', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(OptionGroup, { legend: 'Toppings', multiple: true, selectAll: true, required: true }, () => [
          h(OptionGroupOption, { value: 'ham' }, () => 'Ham'),
        ]),
      ),
    );

    expect(html).toContain(
      '<p id="v-0-validation" class="artui-option-group-error" data-artui-validation-message data-allow-mismatch="text"></p>' +
        '<label class="artui-option-group-option" data-artui-select-all><input type="checkbox">' +
        '<span class="artui-option-group-label">Select all</span></label>',
    );
  });
});
