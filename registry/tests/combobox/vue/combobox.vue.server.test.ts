// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Combobox from '../../../components/combobox/vue/combobox.vue';
import ComboboxGroup from '../../../components/combobox/vue/combobox-group.vue';
import ComboboxOption from '../../../components/combobox/vue/combobox-option.vue';

import type { Component } from 'vue';

function renderCities(props: Record<string, unknown>): Promise<string> {
  return renderToString(
    createSSRApp(() =>
      h(Combobox as Component, props, () => [
        h(ComboboxOption, { value: 'bru' }, () => 'Brussels'),
        h(ComboboxGroup, { label: 'Flanders' }, () => [h(ComboboxOption, { value: 'ant' }, () => 'Antwerp')]),
      ]),
    ),
  );
}

describe('Combobox (Vue) on the server', () => {
  it('renders the label, the input, the clear button and the listbox into the server HTML', async () => {
    const html = await renderCities({ id: 'city', label: 'City', name: 'city', filter: true, clearable: true });

    expect(html).toBe(
      '<artui-combobox data-allow-mismatch="attribute" filter><label id="v-0-label" for="city" class="artui-combobox-label">City</label>' +
        '<input name="city" autocomplete="off" data-allow-mismatch="attribute" id="city" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="v-0-listbox">' +
        '<button type="button" tabindex="-1" aria-label="Clear"><svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"></path></svg></button>' +
        '<div id="v-0-listbox" popover="manual" data-allow-mismatch="attribute" role="listbox" aria-labelledby="v-0-label"><!--[-->' +
        '<div id="v-1" data-value="bru" data-allow-mismatch="attribute" role="option" aria-selected="false"><!--[-->Brussels<!--]--></div>' +
        '<div role="group" aria-label="Flanders" data-allow-mismatch="attribute"><div aria-hidden="true" class="artui-combobox-group-label">Flanders</div><!--[-->' +
        '<div id="v-2" data-value="ant" data-allow-mismatch="attribute" role="option" aria-selected="false"><!--[-->Antwerp<!--]--></div><!--]--></div><!--]--></div></artui-combobox>',
    );
  });

  it('renders the text of the option the value names', async () => {
    const html = await renderCities({ 'aria-label': 'City', modelValue: 'ant' });

    expect(html).toContain('value="Antwerp"');
  });

  it('puts the value on the host', async () => {
    const html = await renderCities({ 'aria-label': 'City', modelValue: 'ant' });

    expect(html).toContain('<artui-combobox data-allow-mismatch="attribute" value="ant">');
  });

  it('renders the strings it is given', async () => {
    const html = await renderCities({
      'aria-label': 'Stad',
      loading: true,
      freeText: true,
      loadingMessage: 'Laden…',
      noResultsMessage: 'Geen resultaten.',
      resultsMessage: '{count} resultaten.',
      oneResultMessage: '1 resultaat.',
      invalidMessage: 'Kies een stad.',
    });

    expect(html).toContain(
      '<artui-combobox data-allow-mismatch="attribute" free-text loading loading-message="Laden…" no-results-message="Geen resultaten." results-message="{count} resultaten." one-result-message="1 resultaat." invalid-message="Kies een stad.">',
    );
  });

  it('names the listbox with the aria-label of the input', async () => {
    const html = await renderCities({ 'aria-label': 'City' });

    expect(html).toContain('role="listbox" aria-label="City"');
  });
});
