import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, defineComponent, h, ref } from 'vue';

import RadioGroup from '../../../components/radio-group/vue/radio-group.vue';
import RadioGroupOption from '../../../components/radio-group/vue/radio-group-option.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import type { VNode } from 'vue';

const ERROR = 'data-artui-error';

function options(): VNode[] {
  return [
    h(RadioGroupOption, { value: 'standard', description: '3 to 5 working days' }, () => 'Standard'),
    h(RadioGroupOption, { value: 'express' }, () => 'Express'),
  ];
}

const BoundDelivery = defineComponent({
  setup() {
    const delivery = ref('standard');
    return () =>
      h('form', [
        h(
          RadioGroup,
          {
            legend: 'Delivery',
            name: 'delivery',
            modelValue: delivery.value,
            'onUpdate:modelValue': (value: string) => {
              delivery.value = value;
            },
          },
          options,
        ),
        h('output', delivery.value),
      ]);
  },
});

function getHost(): HTMLElement {
  return document.querySelector('artui-radio-group') as HTMLElement;
}

describe('RadioGroup (Vue)', () => {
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
      await mountVue(() => h(RadioGroup, { legend: 'Delivery' }, options));

      expect(screen.getByRole('group')).toHaveAccessibleName('Delivery');
    });

    it('keeps the description out of the radio name', async () => {
      await mountVue(() => h(RadioGroup, { legend: 'Delivery' }, options));

      expect(screen.getByRole('radio', { name: 'Standard' })).toBeInTheDocument();
    });

    it('describes a radio with its description', async () => {
      await mountVue(() => h(RadioGroup, { legend: 'Delivery' }, options));

      expect(screen.getByRole('radio', { name: 'Standard' })).toHaveAccessibleDescription('3 to 5 working days');
    });

    it('gives the radios a shared generated name when none is passed', async () => {
      await mountVue(() => h(RadioGroup, { legend: 'Delivery' }, options));
      const [standard, express] = screen.getAllByRole('radio') as HTMLInputElement[];

      expect(standard?.name).toBe(express?.name);
    });

    it('names the group with aria-labelledby', async () => {
      await mountVue(() => [
        h('h2', { id: 'delivery-title' }, 'Delivery'),
        h(RadioGroup, { 'aria-labelledby': 'delivery-title' }, options),
      ]);

      expect(screen.getByRole('group')).toHaveAccessibleName('Delivery');
    });

    it('describes the group with the hint and aria-describedby', async () => {
      await mountVue(() => [
        h('p', { id: 'intro' }, 'Shipping is free.'),
        h(RadioGroup, { legend: 'Delivery', hint: 'We ship from Ghent.', 'aria-describedby': 'intro' }, options),
      ]);

      expect(screen.getByRole('group')).toHaveAccessibleDescription('We ship from Ghent. Shipping is free.');
    });

    it('renders correct markup that the element accepts', async () => {
      await mountVue(() => h(RadioGroup, { legend: 'Delivery', required: true }, options));

      expect(getHost()).not.toHaveAttribute(ERROR);
    });

    it('throws for an option outside a group', async () => {
      await expect(mountVue(() => h(RadioGroupOption, { value: 's' }, () => 'Small'))).rejects.toThrow(
        'inside <RadioGroup>',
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
          RadioGroup,
          {
            legend: 'Delivery',
            modelValue: delivery.value,
            'onUpdate:modelValue': (value: string) => {
              delivery.value = value;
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
      await mountVue(() => h(RadioGroup, { legend: 'Delivery', defaultValue: 'express' }, options));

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
      await mountVue(() => h(RadioGroup, { legend: 'Delivery', error: 'Choose how we deliver.' }, options));

      expect(screen.getByRole('group')).toHaveAccessibleDescription('Choose how we deliver.');
    });

    it('marks the radios invalid for the error prop', async () => {
      await mountVue(() => h(RadioGroup, { legend: 'Delivery', error: 'Choose how we deliver.' }, options));

      expect(screen.getByRole('radio', { name: 'Express' })).toHaveAttribute('aria-invalid', 'true');
    });

    it('describes the group with requiredMessage after a failed submit', async () => {
      await mountVue(() =>
        h('form', [h(RadioGroup, { legend: 'Delivery', required: true, requiredMessage: 'Choose a delivery.' }, options)]),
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
        h(RadioGroup, { legend: 'Delivery', required: true, error: 'Choose how we deliver.' }, options),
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
