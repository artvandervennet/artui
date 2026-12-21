import { screen } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';

import Field from '../../../components/field/vue/field.vue';
import Password from '../../../components/password/vue/password.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

import type { FieldControlAttributes } from '../../../components/field/vue/field.vue';

function getInput(): HTMLInputElement {
  return document.querySelector('artui-field input') as HTMLInputElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-field') as HTMLElement;
}

const emailInput = (): ReturnType<typeof h> => h('input', { type: 'email', name: 'email', autocomplete: 'email' });

// What pakske's useForm does after a failed request: set the errors, wait a
// tick, then focus the first control marked invalid.
const ServerErrorForm = defineComponent({
  setup() {
    const error = ref<string>();
    async function run(): Promise<void> {
      error.value = 'This address is already registered.';
      await nextTick();
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
    return () =>
      h('form', [
        h(Field, { label: 'Email', error: error.value }, { default: emailInput }),
        h('button', { type: 'button', onClick: run }, 'Send'),
      ]);
  },
});

describe('Field (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders the label inside the host, first', async () => {
      await mountVue(() => h(Field, { label: 'Email' }, { default: emailInput }));

      expect(getHost().firstElementChild).toHaveTextContent('Email');
    });

    it('names a control in the default slot after the label', async () => {
      await mountVue(() => h(Field, { label: 'Email' }, { default: emailInput }));

      expect(screen.getByLabelText('Email')).toBe(getInput());
    });

    it('describes the control with the hint', async () => {
      await mountVue(() => h(Field, { label: 'Email', hint: 'We only use it for the receipt.' }, { default: emailInput }));

      expect(getInput()).toHaveAccessibleDescription('We only use it for the receipt.');
    });

    it('describes the control with the error prop', async () => {
      await mountVue(() => h(Field, { label: 'Email', error: 'Taken.' }, { default: emailInput }));

      expect(getInput()).toHaveAccessibleDescription('Taken.');
    });

    it('passes the control attributes through the slot', async () => {
      await mountVue(() =>
        h(
          Field,
          { label: 'Email', id: 'email', error: 'Taken.' },
          { default: ({ control }: { control: FieldControlAttributes }) => h('input', { type: 'email', autocomplete: 'email', ...control }) },
        ),
      );

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('names a Password through the label id the slot passes', async () => {
      await mountVue(() =>
        h(
          Field,
          { label: 'Password' },
          { default: ({ control }: { control: FieldControlAttributes }) => h(Password, { ...control, autocomplete: 'current-password' }) },
        ),
      );

      expect(getInput()).toHaveAccessibleName('Password');
    });

    it('reports nothing for a Password in a field', async () => {
      await mountVue(() =>
        h(
          Field,
          { label: 'Password' },
          { default: ({ control }: { control: FieldControlAttributes }) => h(Password, { ...control, autocomplete: 'current-password' }) },
        ),
      );

      expect(document.querySelectorAll('[data-artui-error]')).toHaveLength(0);
    });

    it('writes the validation messages as host attributes', async () => {
      await mountVue(() =>
        h(Field, { label: 'Email', validate: true, messages: { valueMissing: 'Enter your email address.' } }, { default: emailInput }),
      );

      expect(getHost()).toHaveAttribute('value-missing-message', 'Enter your email address.');
    });

    it('turns on validation with the validation attribute', async () => {
      await mountVue(() => h(Field, { label: 'Email', validate: true }, { default: emailInput }));

      expect(getHost()).toHaveAttribute('validation');
    });

    it('sets the wording of the marks as custom properties on the host', async () => {
      await mountVue(() => h(Field, { label: 'Phone', marker: 'optional', optionalText: '(optioneel)' }, { default: emailInput }));

      expect(getHost().style.getPropertyValue('--artui-field-optional-text')).toBe('"(optioneel)"');
    });
  });

  describe('errors', () => {
    it('lets useForm focus the control the app marked invalid after a tick', async () => {
      await mountVue(ServerErrorForm);

      screen.getByRole('button', { name: 'Send' }).click();
      await flush();

      expect(getInput()).toHaveFocus();
    });
  });

  describe('hydration', () => {
    it('hydrates a plain slot without warnings', async () => {
      const { warnings } = await hydrateVue(() =>
        h(Field, { label: 'Email', hint: 'Hint', error: 'Taken.' }, { default: emailInput }),
      );

      expect(warnings).toEqual([]);
    });

    it('wires a plain slot once hydrated', async () => {
      await hydrateVue(() => h(Field, { label: 'Email', hint: 'Hint' }, { default: emailInput }));
      await flush();

      expect(getInput()).toHaveAccessibleName('Email');
    });
  });
});
