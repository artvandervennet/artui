import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, defineComponent, h, ref } from 'vue';

import OptionGroup from '../../../components/option-group/vue/option-group.vue';
import OptionGroupOption from '../../../components/option-group/vue/option-group-option.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import type { VNode } from 'vue';

const ERROR = 'data-artui-error';

function options(): VNode[] {
  return [
    h(OptionGroupOption, { value: 'standard', description: '3 to 5 working days' }, () => 'Standard'),
    h(OptionGroupOption, { value: 'express' }, () => 'Express'),
  ];
}

const BoundDelivery = defineComponent({
  setup() {
    const delivery = ref('standard');
    return () =>
      h('form', [
        h(
          OptionGroup,
          {
            legend: 'Delivery',
            name: 'delivery',
            modelValue: delivery.value,
            // h() cannot read the mode from the props, so it types the value as either.
            'onUpdate:modelValue': (value: string | string[]) => {
              delivery.value = value as string;
            },
          },
          options,
        ),
        h('output', delivery.value),
      ]);
  },
});

function getHost(): HTMLElement {
  return document.querySelector('artui-option-group') as HTMLElement;
}

describe('OptionGroup (Vue) without multiple', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('names the group after the legend', async () => {
      await mountVue(() => h(OptionGroup, { legend: 'Delivery' }, options));

      expect(screen.getByRole('group')).toHaveAccessibleName('Delivery');
    });

    it('keeps the description out of the radio name', async () => {
      await mountVue(() => h(OptionGroup, { legend: 'Delivery' }, options));

      expect(screen.getByRole('radio', { name: 'Standard' })).toBeInTheDocument();
    });

    it('describes a radio with its description', async () => {
      await mountVue(() => h(OptionGroup, { legend: 'Delivery' }, options));

      expect(screen.getByRole('radio', { name: 'Standard' })).toHaveAccessibleDescription('3 to 5 working days');
    });

    it('gives the radios a shared generated name when none is passed', async () => {
      await mountVue(() => h(OptionGroup, { legend: 'Delivery' }, options));
      const [standard, express] = screen.getAllByRole('radio') as HTMLInputElement[];

      expect(standard?.name).toBe(express?.name);
    });

    it('names the group with aria-labelledby', async () => {
      await mountVue(() => [
        h('h2', { id: 'delivery-title' }, 'Delivery'),
        h(OptionGroup, { 'aria-labelledby': 'delivery-title' }, options),
      ]);

      expect(screen.getByRole('group')).toHaveAccessibleName('Delivery');
    });

    it('describes the group with the hint and aria-describedby', async () => {
      await mountVue(() => [
        h('p', { id: 'intro' }, 'Shipping is free.'),
        h(OptionGroup, { legend: 'Delivery', hint: 'We ship from Ghent.', 'aria-describedby': 'intro' }, options),
      ]);

      expect(screen.getByRole('group')).toHaveAccessibleDescription('We ship from Ghent. Shipping is free.');
    });

    it('renders correct markup that the element accepts', async () => {
      await mountVue(() => h(OptionGroup, { legend: 'Delivery', required: true }, options));

      expect(getHost()).not.toHaveAttribute(ERROR);
    });

    it('throws for an option outside a group', async () => {
      await expect(mountVue(() => h(OptionGroupOption, { value: 's' }, () => 'Small'))).rejects.toThrow(
        'must be inside <OptionGroup>',
      );
    });
  });

  describe('v-model', () => {
    it('checks the bound option', async () => {
      await mountVue(BoundDelivery);

      expect(screen.getByRole('radio', { name: 'Standard' })).toBeChecked();
    });

    it('updates the bound value when the user picks an option', async () => {
      await mountVue(BoundDelivery);

      await userEvent.click(screen.getByText('Express'));

      expect(screen.getByRole('status')).toHaveTextContent('express');
    });

    it('checks the option a new bound value names after the user chose another', async () => {
      const delivery = ref('standard');
      await mountVue(() =>
        h(
          OptionGroup,
          {
            legend: 'Delivery',
            modelValue: delivery.value,
            // h() cannot read the mode from the props, so it types the value as either.
            'onUpdate:modelValue': (value: string | string[]) => {
              delivery.value = value as string;
            },
          },
          options,
        ),
      );
      await userEvent.click(screen.getByText('Express'));

      delivery.value = 'standard';
      await flush();

      expect(screen.getByRole('radio', { name: 'Standard' })).toBeChecked();
    });

    it('checks the default-value option without v-model', async () => {
      await mountVue(() => h(OptionGroup, { legend: 'Delivery', defaultValue: 'express' }, options));

      expect(screen.getByRole('radio', { name: 'Express' })).toBeChecked();
    });

    it('submits the chosen value with the form', async () => {
      await mountVue(BoundDelivery);

      await userEvent.click(screen.getByText('Express'));

      expect(new FormData(document.querySelector('form') as HTMLFormElement).get('delivery')).toBe('express');
    });
  });

  describe('errors', () => {
    it('shows the error prop as the group description', async () => {
      await mountVue(() => h(OptionGroup, { legend: 'Delivery', error: 'Choose how we deliver.' }, options));

      expect(screen.getByRole('group')).toHaveAccessibleDescription('Choose how we deliver.');
    });

    it('marks the radios invalid for the error prop', async () => {
      await mountVue(() => h(OptionGroup, { legend: 'Delivery', error: 'Choose how we deliver.' }, options));

      expect(screen.getByRole('radio', { name: 'Express' })).toHaveAttribute('aria-invalid', 'true');
    });

    it('describes the group with requiredMessage after a failed submit', async () => {
      await mountVue(() =>
        h('form', [h(OptionGroup, { legend: 'Delivery', required: true, requiredMessage: 'Choose a delivery.' }, options)]),
      );

      (document.querySelector('form') as HTMLFormElement).checkValidity();
      await flush();

      expect(screen.getByRole('group')).toHaveAccessibleDescription('Choose a delivery.');
    });
  });

  describe('hydration', () => {
    it('hydrates without a mismatch', async () => {
      const { warnings } = await hydrateVue(BoundDelivery);

      expect(warnings).toEqual([]);
    });

    it('hydrates a server error without a mismatch', async () => {
      const { warnings } = await hydrateVue(() =>
        h(OptionGroup, { legend: 'Delivery', required: true, error: 'Choose how we deliver.' }, options),
      );

      expect(warnings).toEqual([]);
    });

    it('takes over a choice the user made before hydration', async () => {
      const container = document.createElement('div');
      document.body.append(container);
      container.innerHTML = await renderVueToString(BoundDelivery);
      await flush();
      (container.querySelector('input[value="express"]') as HTMLInputElement).click();
      await flush();
      const app = createSSRApp(BoundDelivery);
      app.config.warnHandler = () => {};

      app.mount(container);
      await flush();

      expect(screen.getByRole('status')).toHaveTextContent('express');
      app.unmount();
    });

    it('lets the user pick an option once hydrated', async () => {
      await hydrateVue(BoundDelivery);

      await userEvent.click(screen.getByText('Express'));

      expect(screen.getByRole('status')).toHaveTextContent('express');
    });
  });
});
