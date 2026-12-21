// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import CheckboxGroup from '../../../components/checkbox-group/vue/checkbox-group.vue';
import CheckboxGroupOption from '../../../components/checkbox-group/vue/checkbox-group-option.vue';

describe('CheckboxGroup (Vue) on the server', () => {
  it('renders the fieldset, the legend and the checked boxes into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(CheckboxGroup, { legend: 'Toppings', name: 'toppings', defaultValue: ['ham'] }, () => [
          h(CheckboxGroupOption, { value: 'cheese' }, () => 'Cheese'),
          h(CheckboxGroupOption, { value: 'ham', description: 'From the farm' }, () => 'Ham'),
        ]),
      ),
    );

    expect(html).toBe(
        '<artui-checkbox-group data-allow-mismatch="attribute"><fieldset data-allow-mismatch="attribute">' +
        '<legend class="artui-checkbox-group-legend">Toppings</legend><!--v-if--><!--v-if--><!--v-if--><!--v-if--><!--[-->' +
        '<label class="artui-checkbox-group-option"><input type="checkbox" name="toppings" value="cheese" data-allow-mismatch="attribute">' +
        '<span id="v-1-label" class="artui-checkbox-group-label"><!--[-->Cheese<!--]--></span><!----></label>' +
        '<label class="artui-checkbox-group-option">' +
        '<input type="checkbox" name="toppings" value="ham" checked aria-labelledby="v-2-label" aria-describedby="v-2-description" data-allow-mismatch="attribute">' +
        '<span id="v-2-label" class="artui-checkbox-group-label"><!--[-->Ham<!--]--></span>' +
        '<span id="v-2-description" class="artui-checkbox-group-description" data-artui-description>From the farm</span></label><!--]--></fieldset>' +
        '</artui-checkbox-group>',
    );
  });

  it('renders the bound value, the limits, the hint and the error', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          CheckboxGroup,
          {
            legend: 'Toppings',
            modelValue: ['ham'],
            max: 2,
            hint: 'Choose up to 2.',
            error: 'Try again.',
            variant: 'cards',
            orientation: 'horizontal',
            minMessage: 'Kies {min}.',
          },
          () => [h(CheckboxGroupOption, { value: 'ham' }, () => 'Ham')],
        ),
      ),
    );

    expect(html).toBe(
        '<artui-checkbox-group data-allow-mismatch="attribute" data-invalid value="[&quot;ham&quot;]" max="2" min-message="Kies {min}." variant="cards" orientation="horizontal">' +
        '<fieldset aria-describedby="v-0-hint v-0-error" data-allow-mismatch="attribute">' +
        '<legend class="artui-checkbox-group-legend">Toppings</legend>' +
        '<p id="v-0-hint" class="artui-checkbox-group-hint" data-artui-hint>Choose up to 2.</p>' +
        '<p id="v-0-error" class="artui-checkbox-group-error" data-artui-error-message>Try again.</p>' +
        '<p id="v-0-validation" class="artui-checkbox-group-error" data-artui-validation-message data-allow-mismatch="text"></p><!--v-if--><!--[-->' +
        '<label class="artui-checkbox-group-option"><input type="checkbox" value="ham" checked aria-invalid="true" data-allow-mismatch="attribute">' +
        '<span id="v-1-label" class="artui-checkbox-group-label"><!--[-->Ham<!--]--></span><!----></label><!--]--></fieldset></artui-checkbox-group>',
    );
  });

  it('renders the select-all checkbox and an empty validation message', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(CheckboxGroup, { legend: 'Toppings', selectAll: true, required: true }, () => [
          h(CheckboxGroupOption, { value: 'ham' }, () => 'Ham'),
        ]),
      ),
    );

    expect(html).toContain(
        '<p id="v-0-validation" class="artui-checkbox-group-error" data-artui-validation-message data-allow-mismatch="text"></p>' +
        '<label class="artui-checkbox-group-option" data-artui-select-all><input type="checkbox">' +
        '<span class="artui-checkbox-group-label">Select all</span></label>',
    );
  });
});
