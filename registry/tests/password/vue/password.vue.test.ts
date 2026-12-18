import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, defineComponent, h, ref } from 'vue';

import Password from '../../../components/password/vue/password.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

function getInput(): HTMLInputElement {
  return document.querySelector('artui-password > input') as HTMLInputElement;
}

function getToggle(): HTMLButtonElement {
  return document.querySelector('artui-password > button') as HTMLButtonElement;
}

const BoundPassword = defineComponent({
  setup() {
    const password = ref('');
    return () =>
      h('div', [
        h(Password, {
          label: 'Password',
          autocomplete: 'current-password',
          modelValue: password.value,
          'onUpdate:modelValue': (value: string) => {
            password.value = value;
          },
        }),
        h('output', { id: 'bound' }, password.value),
      ]);
  },
});

describe('Password (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('names the input after the label prop', async () => {
      await mountVue(() => h(Password, { label: 'Password', autocomplete: 'current-password' }));

      expect(screen.getByLabelText('Password')).toBe(getInput());
    });

    it('names the input with aria-label', async () => {
      await mountVue(() => h(Password, { 'aria-label': 'New password', autocomplete: 'new-password' }));

      expect(getInput()).toHaveAccessibleName('New password');
    });

    it('names the input with aria-labelledby', async () => {
      await mountVue(() => [
        h('span', { id: 'outer' }, 'Account password'),
        h(Password, { 'aria-labelledby': 'outer', autocomplete: 'current-password' }),
      ]);

      expect(getInput()).toHaveAccessibleName('Account password');
    });

    it('takes its name from an outer <label for> through aria-labelledby', async () => {
      await mountVue(() => [
        h('label', { id: 'outer-label', for: 'pw' }, 'Account password'),
        h(Password, { id: 'pw', 'aria-labelledby': 'outer-label', autocomplete: 'current-password' }),
      ]);

      expect(document.querySelector('artui-password')).not.toHaveAttribute('data-artui-error');
    });

    it('marks the label it renders for styling', async () => {
      await mountVue(() => h(Password, { label: 'Password', autocomplete: 'current-password' }));

      expect(screen.getByText('Password')).toHaveClass('artui-password-label');
    });

    it('renders a password input', async () => {
      await mountVue(() => h(Password, { label: 'Password', autocomplete: 'current-password' }));

      expect(getInput()).toHaveAttribute('type', 'password');
    });

    it('passes autocomplete to the input', async () => {
      await mountVue(() => h(Password, { label: 'Password', autocomplete: 'new-password' }));

      expect(getInput()).toHaveAttribute('autocomplete', 'new-password');
    });

    it('passes other attributes to the input', async () => {
      await mountVue(() => h(Password, { label: 'Password', autocomplete: 'new-password', minlength: 8, class: 'field' }));

      expect(getInput()).toHaveClass('field');
    });

    it('uses the id it is given for the input', async () => {
      await mountVue(() => h(Password, { id: 'pw', label: 'Password', autocomplete: 'current-password' }));

      expect(getInput()).toHaveAttribute('id', 'pw');
    });

    it('renders the button after the input, so the element adds none', async () => {
      await mountVue(() => h(Password, { label: 'Password', autocomplete: 'current-password' }));

      expect(document.querySelectorAll('artui-password > button')).toHaveLength(1);
    });

    it('names the button after toggleLabel', async () => {
      await mountVue(() =>
        h(Password, { label: 'Wachtwoord', autocomplete: 'current-password', toggleLabel: 'Wachtwoord tonen' }),
      );

      expect(getToggle()).toHaveAccessibleName('Wachtwoord tonen');
    });

    it('passes shownMessage to the element', async () => {
      await mountVue(() =>
        h(Password, { label: 'Wachtwoord', autocomplete: 'current-password', shownMessage: 'Wachtwoord zichtbaar' }),
      );

      expect(document.querySelector('artui-password')).toHaveAttribute('shown-message', 'Wachtwoord zichtbaar');
    });

    it('disables the button with the input', async () => {
      await mountVue(() => h(Password, { label: 'Password', autocomplete: 'current-password', disabled: true }));

      expect(getToggle()).toBeDisabled();
    });

    it('reports nothing for a complete field', async () => {
      await mountVue(() => h(Password, { label: 'Password', autocomplete: 'current-password' }));

      expect(document.querySelector('artui-password')).not.toHaveAttribute('data-artui-error');
    });

    it('mounts without a Vue warning', async () => {
      const { warnings } = await mountVue(() => h(Password, { label: 'Password', autocomplete: 'current-password' }));

      expect(warnings).toEqual([]);
    });
  });

  describe('v-model', () => {
    it('reports what the user types', async () => {
      await mountVue(BoundPassword);

      await userEvent.type(getInput(), 'abc');

      expect(document.getElementById('bound')).toHaveTextContent('abc');
    });

    it('keeps the password shown while the user types', async () => {
      await mountVue(BoundPassword);
      await userEvent.click(getToggle());

      await userEvent.type(getInput(), 'abc');

      expect(getInput()).toHaveAttribute('type', 'text');
    });
  });

  describe('server HTML', () => {
    it('hydrates without a Vue warning', async () => {
      const { warnings } = await hydrateVue(() => h(Password, { label: 'Password', autocomplete: 'current-password' }));

      expect(warnings).toEqual([]);
    });

    // The user may type before the app hydrates.
    it('keeps what the user typed before hydration', async () => {
      const component = () => h(Password, { label: 'Password', autocomplete: 'current-password' });
      const container = document.createElement('div');
      document.body.append(container);
      container.innerHTML = await renderVueToString(component);
      await flush();
      (container.querySelector('input') as HTMLInputElement).value = 'typed early';

      const app = createSSRApp(component);
      app.mount(container);
      await flush();

      expect(container.querySelector('input')).toHaveValue('typed early');
      app.unmount();
    });

    it('lets the button work after hydration', async () => {
      const { container } = await hydrateVue(() => h(Password, { label: 'Password', autocomplete: 'current-password' }));

      (container.querySelector('artui-password > button') as HTMLButtonElement).click();
      await flush();

      expect(container.querySelector('input')).toHaveAttribute('type', 'text');
    });
  });
});
