import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, defineComponent, h, ref } from 'vue';

import Field from '../../../components/field/vue/field.vue';
import NumberField from '../../../components/number-field/vue/number-field.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import type { FieldControlAttributes } from '../../../components/field/vue/field.vue';
import type { VNode } from 'vue';

/** A NumberField in a Field labelled `label`, with the slot's control bound on it. */
function inField(label: string, props: Record<string, unknown> = {}, fieldProps: Record<string, unknown> = {}): VNode {
  return h(Field, { label, ...fieldProps }, {
    default: ({ control }: { control: FieldControlAttributes }) => h(NumberField, { ...control, ...props }),
  });
}

function getInput(): HTMLInputElement {
  return document.querySelector('artui-number-field > input') as HTMLInputElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-number-field') as HTMLElement;
}

/** A parent that binds the field with v-model, shows the model in an <output> and can set it. */
function createBoundField() {
  return defineComponent({
    setup() {
      const quantity = ref<number | null>(1);
      return () =>
        h('div', [
          inField('Quantity', {
            locale: 'en',
            modelValue: quantity.value,
            'onUpdate:modelValue': (next: number | null) => {
              quantity.value = next;
            },
          }),
          h('button', { type: 'button', onClick: () => (quantity.value = 5) }, 'Five'),
          h('button', { type: 'button', onClick: () => (quantity.value = null) }, 'Clear'),
          h('output', { id: 'bound' }, String(quantity.value)),
        ]);
    },
  });
}

function getBound(): string {
  return document.getElementById('bound')?.textContent ?? '';
}

describe('NumberField (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a text input', async () => {
      await mountVue(() => inField('Quantity'));

      expect(getInput()).toHaveAttribute('type', 'text');
    });

    it('names the spinbutton after the label prop', async () => {
      await mountVue(() => inField('Quantity'));

      expect(screen.getByRole('spinbutton')).toHaveAccessibleName('Quantity');
    });

    it('describes the input with the hint', async () => {
      await mountVue(() => inField('Quantity', {}, { hint: 'Up to 10 per order.' }));

      expect(screen.getByRole('spinbutton')).toHaveAccessibleDescription('Up to 10 per order.');
    });

    it('reads the unit with the value', async () => {
      await mountVue(() => inField('Weight', { unit: 'kg', locale: 'en', defaultValue: 2 }));

      expect(getInput()).toHaveAttribute('aria-valuetext', '2 kg');
    });

    it('writes the default value in the locale', async () => {
      await mountVue(() => inField('Price', { locale: 'nl-BE', step: 0.5, defaultValue: 1234.5 }));

      expect(getInput().value).toBe('1.234,5');
    });

    it('puts max on the host', async () => {
      await mountVue(() => inField('Quantity', { max: 10 }));

      expect(getHost()).toHaveAttribute('max', '10');
    });

    it('puts a translated message on the host', async () => {
      await mountVue(() => inField('Aantal', { messages: { rangeOverflow: 'Hoogstens {max}.' } }));

      expect(getHost()).toHaveAttribute('range-overflow-message', 'Hoogstens {max}.');
    });

    it('puts class on the host', async () => {
      await mountVue(() => inField('Quantity', { class: 'narrow' }));

      expect(getHost()).toHaveClass('narrow');
    });

    it('passes other attributes to the input', async () => {
      await mountVue(() => inField('Quantity', { name: 'quantity' }));

      expect(getInput()).toHaveAttribute('name', 'quantity');
    });

    it('marks the input invalid while its Field has an error', async () => {
      await mountVue(() => inField('Quantity', {}, { error: 'Only 3 left.' }));

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('shows its own message in the Field once the person leaves the field', async () => {
      await mountVue(() => inField('Quantity', { locale: 'en', min: 1 }));

      await userEvent.type(getInput(), '0');
      await userEvent.tab();

      expect(screen.getByRole('spinbutton')).toHaveAccessibleDescription('Enter 1 or more.');
    });

    it('raises no development error for a correct field', async () => {
      await mountVue(() => inField('Quantity', { min: 0, max: 10, unit: 'kg', stepButtons: true }, { hint: 'Hint' }));

      expect(document.querySelectorAll('[data-artui-error]')).toHaveLength(0);
    });
  });

  describe('step buttons', () => {
    it('names the increase button after the field', async () => {
      await mountVue(() => inField('Quantity', { stepButtons: true }));

      expect(screen.getByRole('button', { name: 'Increase Quantity' })).toBeInTheDocument();
    });

    it('names the decrease button in the words given', async () => {
      await mountVue(() => inField('Aantal', { stepButtons: { decrease: 'Minder', increase: 'Meer' } }));

      expect(screen.getByRole('button', { name: 'Minder Aantal' })).toBeInTheDocument();
    });

    it('keeps the buttons out of the tab order', async () => {
      await mountVue(() => inField('Quantity', { stepButtons: true }));

      expect(screen.getByRole('button', { name: 'Increase Quantity' })).toHaveAttribute('tabindex', '-1');
    });

    it('renders no buttons without stepButtons', async () => {
      await mountVue(() => inField('Quantity'));

      expect(screen.queryAllByRole('button')).toEqual([]);
    });
  });

  describe('v-model', () => {
    it('updates the model on ArrowUp', async () => {
      await mountVue(createBoundField());

      getInput().focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(getBound()).toBe('2');
    });

    it('updates the model with the number the person types', async () => {
      await mountVue(createBoundField());

      await userEvent.clear(getInput());
      await userEvent.type(getInput(), '12');

      expect(getBound()).toBe('12');
    });

    it('leaves the text alone while the person types', async () => {
      await mountVue(createBoundField());

      await userEvent.clear(getInput());
      await userEvent.type(getInput(), '1234');

      expect(getInput().value).toBe('1234');
    });

    it('keeps text that is not a number when the model becomes null', async () => {
      await mountVue(createBoundField());

      await userEvent.clear(getInput());
      await userEvent.type(getInput(), '1x');

      expect(getInput().value).toBe('1x');
    });

    it('writes a number the app sets', async () => {
      await mountVue(createBoundField());

      await userEvent.click(screen.getByRole('button', { name: 'Five' }));
      await flush();

      expect(getInput().value).toBe('5');
    });

    it('empties the field when the app sets null', async () => {
      await mountVue(createBoundField());

      await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
      await flush();

      expect(getInput().value).toBe('');
    });

    it('leaves an uncontrolled field with its default value', async () => {
      await mountVue(() => inField('Quantity', { defaultValue: 3 }));

      expect(getInput().value).toBe('3');
    });
  });

  describe('hydration', () => {
    it('hydrates without a warning', async () => {
      const { warnings } = await hydrateVue(createBoundField());

      expect(warnings).toEqual([]);
    });

    // The person may type before the app hydrates.
    it('keeps text typed before hydration', async () => {
      const component = createBoundField();
      const container = document.createElement('div');
      document.body.append(container);
      container.innerHTML = await renderVueToString(component);
      await flush();
      (container.querySelector('input') as HTMLInputElement).value = '7';

      const app = createSSRApp(component);
      app.mount(container);
      await flush();

      expect((container.querySelector('input') as HTMLInputElement).value).toBe('7');
      app.unmount();
    });

    it('passes a number typed before hydration on to the model', async () => {
      const component = createBoundField();
      const container = document.createElement('div');
      document.body.append(container);
      container.innerHTML = await renderVueToString(component);
      await flush();
      (container.querySelector('input') as HTMLInputElement).value = '7';

      const app = createSSRApp(component);
      app.mount(container);
      await flush();

      expect(getBound()).toBe('7');
      app.unmount();
    });

    it('steps after hydration', async () => {
      await hydrateVue(createBoundField());

      getInput().focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(getBound()).toBe('2');
    });
  });
});
