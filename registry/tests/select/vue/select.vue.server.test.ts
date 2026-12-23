// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Select from '../../../components/select/vue/select.vue';
import SelectContent from '../../../components/select/vue/select-content.vue';
import SelectControl from '../../../components/select/vue/select-control.vue';
import SelectGroup from '../../../components/select/vue/select-group.vue';
import SelectOption from '../../../components/select/vue/select-option.vue';

import type { VNode } from 'vue';

function countryOptions(): VNode[] {
  return [
    h(SelectOption, { value: 'be' }, () => 'Belgium'),
    h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
    h(SelectOption, { value: 'fr', disabled: true }, () => 'France'),
  ];
}

describe('Select (Vue) on the server', () => {
  it('renders a working native select into the server HTML (single)', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Select, { 'aria-label': 'Country', name: 'country', defaultValue: 'nl' }, () => [
          h(SelectOption, { value: 'be' }, () => 'Belgium'),
          h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-select><!----><select aria-label="Country" name="country"><!--[-->' +
        '<option value="be"><!--[-->Belgium<!--]--></option>' +
        '<option value="nl" selected><!--[-->Netherlands<!--]--></option>' +
        '<!--]--></select></artui-select>',
    );
  });

  it('renders the label of a single select into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Select, { label: 'Country', name: 'country' }, () => [h(SelectOption, { value: 'be' }, () => 'Belgium')]),
      ),
    );

    expect(html).toBe(
      '<artui-select><label for="v-0-select" slot="label" class="artui-select-label">Country</label>' +
        '<select id="v-0-select" name="country"><!--[-->' +
        '<option value="be"><!--[-->Belgium<!--]--></option>' +
        '<!--]--></select></artui-select>',
    );
  });

  it('renders a working native select multiple into the server HTML (multi)', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Select, { multiple: true, defaultValue: ['be'] }, () => [
          h(SelectControl, { 'aria-label': 'Countries' }),
          h(SelectContent, null, countryOptions),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-select><!----><select aria-label="Countries" id="v-0-select" multiple><!--[-->' +
        '<option value="be" selected><!--[-->Belgium<!--]--></option>' +
        '<option value="nl"><!--[-->Netherlands<!--]--></option>' +
        '<option value="fr" disabled><!--[-->France<!--]--></option>' +
        '<!--]--></select></artui-select>',
    );
  });

  it('renders the visible label, the element attributes and the groups into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Select, { multiple: true, modelValue: ['be'], open: true, name: 'countries' }, () => [
          h(
            SelectControl,
            {
              class: 'my-control',
              placeholder: 'Choisir',
              removeLabel: (label: string) => `Supprimer ${label}`,
              showClearAll: true,
              clearAllLabel: 'Tout effacer',
            },
            () => 'Pays',
          ),
          h(SelectContent, null, () =>
            h(SelectGroup, { label: 'Benelux' }, () => h(SelectOption, { value: 'be' }, () => 'Belgique')),
          ),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-select class="my-control" open data-open data-value="[&quot;be&quot;]" placeholder="Choisir" show-clear-all clear-all-label="Tout effacer" remove-label="Supprimer {label}">' +
        '<label for="v-0-select" slot="label" class="artui-select-label">Pays</label>' +
        '<select id="v-0-select" multiple name="countries">' +
        '<optgroup label="Benelux"><!--[--><option value="be" selected><!--[-->Belgique<!--]--></option><!--]--></optgroup>' +
        '</select></artui-select>',
    );
  });

  // The server renderer writes `open` as a boolean attribute even on a custom
  // element, and the element reads any `open` as open.
  it('does not open a select bound closed from its server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Select, { multiple: true, open: false }, () => [
          h(SelectControl, { 'aria-label': 'Countries' }),
          h(SelectContent, null, countryOptions),
        ]),
      ),
    );

    expect(html).toContain('<artui-select><!----><select');
  });
});
