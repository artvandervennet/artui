import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import OptionGroup from '../../../components/option-group/vue/option-group.vue';
import OptionGroupOption from '../../../components/option-group/vue/option-group-option.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

type GroupProps = Record<string, unknown>;

function toppings(): ReturnType<typeof h>[] {
  return [
    h(OptionGroupOption, { value: 'cheese' }, () => 'Cheese'),
    h(OptionGroupOption, { value: 'ham', description: 'From the farm' }, () => 'Ham'),
    h(OptionGroupOption, { value: 'olives' }, () => 'Olives'),
  ];
}

function group(props: GroupProps = {}): ReturnType<typeof defineComponent> {
  return defineComponent(() => () => h(OptionGroup, { legend: 'Toppings', multiple: true, name: 'toppings', ...props }, toppings));
}

const Bound = defineComponent(() => {
  const value = ref<string[]>(['ham']);
  return () =>
    h(
      OptionGroup,
      { legend: 'Toppings', multiple: true, modelValue: value.value, 'onUpdate:modelValue': (next: string | string[]) => (value.value = next as string[]) },
      toppings,
    );
});

const Fixed = defineComponent(
  () => () => h(OptionGroup, { legend: 'Toppings', multiple: true, modelValue: ['ham'], 'onUpdate:modelValue': () => {} }, toppings),
);

function host(): HTMLElement {
  return document.querySelector('artui-option-group') as HTMLElement;
}

function box(name: string): HTMLInputElement {
  return screen.getByRole('checkbox', { name }) as HTMLInputElement;
}

describe('OptionGroup (Vue) with multiple', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('names the group after the legend', async () => {
      await mountVue(group());

      expect(screen.getByRole('group', { name: 'Toppings' })).toBeInTheDocument();
    });

    it('names each checkbox after its slot', async () => {
      await mountVue(group());

      expect(box('Olives')).toHaveAttribute('value', 'olives');
    });

    it('describes a checkbox with its description', async () => {
      await mountVue(group());

      expect(box('Ham')).toHaveAccessibleDescription('From the farm');
    });

    it('gives every checkbox the group name', async () => {
      await mountVue(group());

      expect(box('Cheese')).toHaveAttribute('name', 'toppings');
    });

    it('describes the group with the hint and the error', async () => {
      await mountVue(group({ hint: 'Choose any.', error: 'We are out of olives.' }));

      expect(screen.getByRole('group')).toHaveAccessibleDescription('Choose any. We are out of olives.');
    });

    it('marks the checkboxes invalid while there is an error', async () => {
      await mountVue(group({ error: 'We are out of olives.' }));

      expect(box('Cheese')).toHaveAttribute('aria-invalid', 'true');
    });

    it('names the group after a heading through aria-labelledby', async () => {
      document.body.innerHTML = '<h2 id="toppings-heading">Pizza toppings</h2>';
      await mountVue(
        defineComponent(() => () => h(OptionGroup, { 'aria-labelledby': 'toppings-heading', multiple: true }, toppings)),
      );

      expect(screen.getByRole('group', { name: 'Pizza toppings' })).toBeInTheDocument();
    });

    it('puts variant and orientation on the host', async () => {
      await mountVue(group({ variant: 'cards', orientation: 'horizontal' }));

      expect([host().getAttribute('variant'), host().getAttribute('orientation')]).toEqual(['cards', 'horizontal']);
    });

    it('reports no misuse', async () => {
      await mountVue(group({ max: 2, hint: 'Choose up to 2.' }));

      expect(host()).not.toHaveAttribute('data-artui-error');
    });

    it('throws for an option outside a OptionGroup', async () => {
      const Lone = defineComponent(() => () => h(OptionGroupOption, { value: 'ham' }, () => 'Ham'));

      await expect(mountVue(Lone)).rejects.toThrow('<OptionGroupOption> must be inside <OptionGroup>');
    });
  });

  describe('value', () => {
    it('checks the boxes in default-value', async () => {
      await mountVue(group({ defaultValue: ['olives'] }));

      expect(box('Olives').checked).toBe(true);
    });

    it('emits update:modelValue with the checked values', async () => {
      const onUpdate = vi.fn();
      await mountVue(group({ defaultValue: ['olives'], 'onUpdate:modelValue': onUpdate }));

      await userEvent.click(box('Cheese'));

      expect(onUpdate).toHaveBeenCalledWith(['cheese', 'olives']);
    });

    it('follows v-model', async () => {
      await mountVue(Bound);

      await userEvent.click(box('Cheese'));
      await flush();

      expect([box('Cheese').checked, box('Ham').checked]).toEqual([true, true]);
    });

    it('keeps a box unchecked when the parent does not take the change', async () => {
      await mountVue(Fixed);

      await userEvent.click(box('Cheese'));
      await flush();

      expect(box('Cheese').checked).toBe(false);
    });
  });

  describe('select all and limits', () => {
    it('renders a select-all checkbox named "Select all"', async () => {
      await mountVue(group({ selectAll: true }));

      expect(box('Select all')).toBeInTheDocument();
    });

    it('names the select-all checkbox after select-all-label', async () => {
      await mountVue(group({ selectAll: true, selectAllLabel: 'Alles kiezen' }));

      expect(box('Alles kiezen')).toBeInTheDocument();
    });

    it('emits every value when select-all is ticked', async () => {
      const onUpdate = vi.fn();
      await mountVue(group({ selectAll: true, 'onUpdate:modelValue': onUpdate }));

      await userEvent.click(box('Select all'));

      expect(onUpdate.mock.calls).toEqual([[['cheese', 'ham', 'olives']]]);
    });

    it('shows the max message as soon as a box too many is ticked', async () => {
      await mountVue(group({ max: 1, hint: 'Choose one.', defaultValue: ['ham'] }));

      await userEvent.click(box('Cheese'));

      expect(screen.getByRole('group')).toHaveAccessibleDescription('Choose one. Select no more than 1.');
    });

    it('uses min-message', async () => {
      await mountVue(group({ min: 2, hint: 'Choose two.', minMessage: 'Kies er minstens {min}.' }));

      expect(box('Cheese').validationMessage).toBe('Kies er minstens 2.');
    });
  });

  describe('hydration', () => {
    it('hydrates without a warning', async () => {
      const { warnings } = await hydrateVue(
        group({ selectAll: true, required: true, hint: 'Choose any.', error: 'Try again.', defaultValue: ['ham'] }),
      );

      expect(warnings).toEqual([]);
    });

    it('keeps the server-checked boxes after hydration', async () => {
      await hydrateVue(group({ defaultValue: ['ham'] }));

      expect(box('Ham').checked).toBe(true);
    });

    it('works after hydration', async () => {
      const onUpdate = vi.fn();
      await hydrateVue(group({ 'onUpdate:modelValue': onUpdate }));

      await userEvent.click(box('Olives'));

      expect(onUpdate).toHaveBeenCalledWith(['olives']);
    });
  });
});
