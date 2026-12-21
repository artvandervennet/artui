import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';

import Combobox from '../../../components/combobox/vue/combobox.vue';
import ComboboxGroup from '../../../components/combobox/vue/combobox-group.vue';
import ComboboxOption from '../../../components/combobox/vue/combobox-option.vue';
import { flush } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';
import { hydrateVue, mountVue } from '../../vue-helpers';

import type { Component } from 'vue';

const CITIES = [
  ['bru', 'Brussels'],
  ['ant', 'Antwerp'],
  ['lie', 'Liège'],
  ['leu', 'Leuven'],
  ['gen', 'Ghent'],
  ['bra', 'Bruges'],
] as const;

function cityOptions(): ReturnType<typeof h>[] {
  return CITIES.map(([value, text]) => h(ComboboxOption, { value }, () => text));
}

// v-model on the value, and the bound value shown next to the field.
const BoundCities = defineComponent({
  setup() {
    const city = ref('ant');
    return () =>
      h('div', [
        h(
          Combobox as Component,
          {
            label: 'City',
            name: 'city',
            filter: true,
            modelValue: city.value,
            'onUpdate:modelValue': (value: string) => {
              city.value = value;
            },
          },
          cityOptions,
        ),
        h('output', { id: 'bound' }, city.value),
        h('button', { type: 'button', id: 'pick-leuven', onClick: () => (city.value = 'leu') }, 'Leuven'),
      ]);
  },
});

const PEOPLE = [
  { id: 'u1', name: 'Jane Doe', email: 'jane@example.com' },
  { id: 'u2', name: 'James Roe', email: 'james@example.com' },
];

// The async path: the app hears the text, loads, and renders the results.
const PersonPicker = defineComponent({
  setup() {
    const results = ref<typeof PEOPLE>([]);
    const person = ref('');
    return () =>
      h('div', [
        h(
          Combobox as Component,
          {
            label: 'Person',
            modelValue: person.value,
            'onUpdate:modelValue': (value: string) => {
              person.value = value;
            },
            onQueryChange: (query: string) => {
              results.value = PEOPLE.filter((candidate) => candidate.name.toLowerCase().includes(query.toLowerCase()));
            },
          },
          () =>
            results.value.map((candidate) =>
              h(ComboboxOption, { key: candidate.id, value: candidate.id, label: candidate.name }, () => [
                h('img', { src: '', alt: '' }),
                h('span', candidate.name),
                ' ',
                h('small', candidate.email),
              ]),
            ),
        ),
        h('output', { id: 'bound' }, person.value),
      ]);
  },
});

function getInput(): HTMLInputElement {
  return document.querySelector('artui-combobox > input') as HTMLInputElement;
}

function getListbox(): HTMLElement {
  return document.querySelector('artui-combobox > [role="listbox"]') as HTMLElement;
}

describe('Combobox (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('names the input after the label prop', async () => {
      await mountVue(() => h(Combobox as Component, { label: 'City' }, cityOptions));

      expect(getInput()).toHaveAccessibleName('City');
    });

    it('names the input with aria-label', async () => {
      await mountVue(() => h(Combobox as Component, { 'aria-label': 'City' }, cityOptions));

      expect(getInput()).toHaveAccessibleName('City');
    });

    it('names the input with aria-labelledby', async () => {
      await mountVue(() => [
        h('span', { id: 'city-label' }, 'City'),
        h(Combobox as Component, { 'aria-labelledby': 'city-label' }, cityOptions),
      ]);

      expect(getInput()).toHaveAccessibleName('City');
    });

    it('names the listbox after the label', async () => {
      await mountVue(() => h(Combobox as Component, { label: 'City' }, cityOptions));

      expect(getListbox()).toHaveAttribute('aria-labelledby', document.querySelector('artui-combobox > label')?.id);
    });

    it('passes other attributes to the input', async () => {
      await mountVue(() => h(Combobox as Component, { label: 'City', placeholder: 'Start typing', class: 'field' }, cityOptions));

      expect(getInput()).toHaveClass('field');
    });

    it('takes autocomplete', async () => {
      await mountVue(() => h(Combobox as Component, { label: 'City', autocomplete: 'address-level2' }, cityOptions));

      expect(getInput()).toHaveAttribute('autocomplete', 'address-level2');
    });

    it('renders a named group', async () => {
      await mountVue(() =>
        h(Combobox as Component, { label: 'City' }, () => [h(ComboboxGroup, { label: 'Flanders' }, cityOptions)]),
      );

      expect(document.querySelector('[role="group"]')).toHaveAttribute('aria-label', 'Flanders');
    });

    it('reports nothing for a complete field', async () => {
      await mountVue(() => h(Combobox as Component, { label: 'City', filter: true }, cityOptions));

      expect(document.querySelector('artui-combobox')).not.toHaveAttribute('data-artui-error');
    });

    it('renders without a Vue warning', async () => {
      const { warnings } = await mountVue(() => h(Combobox as Component, { label: 'City', filter: true, clearable: true }, cityOptions));

      expect(warnings).toEqual([]);
    });
  });

  describe('v-model', () => {
    it('shows the text of the bound option', async () => {
      await mountVue(BoundCities);

      expect(getInput()).toHaveValue('Antwerp');
    });

    it('updates the bound value when an option is accepted', async () => {
      await mountVue(BoundCities);
      const user = userEvent.setup();

      await user.clear(getInput());
      await user.type(getInput(), 'bru');
      await user.keyboard('{ArrowDown}{Enter}');
      await nextTick();

      expect(document.getElementById('bound')).toHaveTextContent('bru');
    });

    it('sets the field when the bound value changes', async () => {
      await mountVue(BoundCities);

      document.getElementById('pick-leuven')?.click();
      await nextTick();
      await flush();

      expect(getInput()).toHaveValue('Leuven');
    });
  });

  describe('options loaded as the user types', () => {
    it('shows the loaded options', async () => {
      await mountVue(PersonPicker);
      const user = userEvent.setup();

      await user.type(getInput(), 'ja');
      await flush();

      expect(getListbox().querySelectorAll('[role="option"]')).toHaveLength(2);
    });

    it('accepts a loaded option by its value', async () => {
      await mountVue(PersonPicker);
      const user = userEvent.setup();

      await user.type(getInput(), 'jane');
      await flush();
      await user.keyboard('{ArrowDown}{Enter}');
      await nextTick();

      expect(document.getElementById('bound')).toHaveTextContent('u1');
    });

    it('writes the option label, not its second line, to the input', async () => {
      await mountVue(PersonPicker);
      const user = userEvent.setup();

      await user.type(getInput(), 'jane');
      await flush();
      await user.keyboard('{ArrowDown}{Enter}');

      expect(getInput()).toHaveValue('Jane Doe');
    });
  });

  describe('hydration', () => {
    it('hydrates without a warning', async () => {
      const { warnings } = await hydrateVue(BoundCities);

      expect(warnings).toEqual([]);
    });

    it('keeps text typed before hydration', async () => {
      const container = document.createElement('div');
      document.body.append(container);
      const { renderVueToString } = await import('../../vue-helpers');
      container.innerHTML = await renderVueToString(BoundCities);
      await flush();
      const input = container.querySelector('input') as HTMLInputElement;
      input.value = 'Leu';
      const { createSSRApp } = await import('vue');

      createSSRApp(BoundCities).mount(container);
      await flush();

      expect(input).toHaveValue('Leu');
    });

    it('works on the server HTML once hydrated', async () => {
      await hydrateVue(BoundCities);
      const user = userEvent.setup();

      await user.clear(getInput());
      await user.type(getInput(), 'leu');
      await user.keyboard('{ArrowDown}{Enter}');
      await nextTick();

      expect(document.getElementById('bound')).toHaveTextContent('leu');
    });
  });
});
