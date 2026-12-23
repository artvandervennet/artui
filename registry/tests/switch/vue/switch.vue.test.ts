import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, defineComponent, h, ref } from 'vue';

import Switch from '../../../components/switch/vue/switch.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

function getInput(): HTMLInputElement {
  return document.querySelector('artui-switch > input') as HTMLInputElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-switch') as HTMLElement;
}

/** A parent that binds the switch with v-model and shows the model in an <output>. */
function createBoundSwitch(options: { initial?: boolean; pending?: boolean; isRefusing?: boolean } = {}) {
  return defineComponent({
    setup() {
      const isOn = ref(options.initial ?? false);
      return () =>
        h('div', [
          h(Switch, {
            label: 'Notifications',
            pending: options.pending,
            modelValue: isOn.value,
            'onUpdate:modelValue': (checked: boolean) => {
              if (!options.isRefusing) isOn.value = checked;
            },
          }),
          h('output', { id: 'bound' }, String(isOn.value)),
        ]);
    },
  });
}

function getBound(): string {
  return document.getElementById('bound')?.textContent ?? '';
}

describe('Switch (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a checkbox with the switch role', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications' }));

      expect(screen.getByRole('switch')).toBe(getInput());
    });

    it('names the switch after the label prop', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications' }));

      expect(screen.getByRole('switch')).toHaveAccessibleName('Notifications');
    });

    it('renders the label inside the host, before the input', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications' }));

      expect(getHost().firstElementChild).toHaveClass('artui-switch-label');
    });

    it('names the switch with aria-label', async () => {
      await mountVue(() => h(Switch, { 'aria-label': 'Dark mode' }));

      expect(screen.getByRole('switch')).toHaveAccessibleName('Dark mode');
    });

    it('names the switch with aria-labelledby', async () => {
      await mountVue(() => [h('span', { id: 'outer' }, 'Email me'), h(Switch, { 'aria-labelledby': 'outer' })]);

      expect(screen.getByRole('switch')).toHaveAccessibleName('Email me');
    });

    it('passes other attributes to the input', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications', name: 'alerts' }));

      expect(getInput()).toHaveAttribute('name', 'alerts');
    });

    it('passes class to the input', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications', class: 'field' }));

      expect(getInput()).toHaveClass('field');
    });

    it('disables the input', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications', disabled: true }));

      expect(getInput()).toHaveAttribute('disabled');
    });

    it('reports nothing in development', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications' }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('v-model', () => {
    it('starts on when the model is true', async () => {
      await mountVue(createBoundSwitch({ initial: true }));

      expect(screen.getByRole('switch')).toBeChecked();
    });

    it('updates the model on a click', async () => {
      await mountVue(createBoundSwitch());

      await userEvent.click(screen.getByRole('switch'));

      expect(getBound()).toBe('true');
    });

    it('switches back when the parent refuses the change', async () => {
      await mountVue(createBoundSwitch({ isRefusing: true }));

      await userEvent.click(screen.getByRole('switch'));
      await flush();

      expect(screen.getByRole('switch')).not.toBeChecked();
    });

    it('keeps its own state without v-model', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications' }));

      await userEvent.click(screen.getByRole('switch'));

      expect(screen.getByRole('switch')).toBeChecked();
    });

    it('passes a change listener through', async () => {
      const onChange = vi.fn();
      await mountVue(() => h(Switch, { label: 'Notifications', onChange }));

      await userEvent.click(screen.getByRole('switch'));

      expect(onChange).toHaveBeenCalledWith(expect.any(Event));
    });
  });

  describe('pending', () => {
    it('marks the input aria-busy', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications', pending: true }));

      expect(getInput()).toHaveAttribute('aria-busy', 'true');
    });

    it('leaves aria-busy out when not pending', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications' }));

      expect(getInput()).not.toHaveAttribute('aria-busy');
    });

    it('leaves the model alone for a click while pending', async () => {
      await mountVue(createBoundSwitch({ pending: true }));

      await userEvent.click(screen.getByRole('switch'));

      expect(getBound()).toBe('false');
    });
  });

  describe('state text', () => {
    it('leaves the state text off by default', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications' }));

      expect(getHost()).not.toHaveAttribute('state-text');
    });

    it('turns the state text on', async () => {
      await mountVue(() => h(Switch, { label: 'Notifications', stateText: true }));

      expect(getHost()).toHaveAttribute('state-text', '');
    });

    it('writes the on text it is given', async () => {
      await mountVue(() => h(Switch, { label: 'Meldingen', stateText: { on: 'Aan', off: 'Uit' } }));

      expect(getHost()).toHaveAttribute('text-on', 'Aan');
    });

    it('writes the off text it is given', async () => {
      await mountVue(() => h(Switch, { label: 'Meldingen', stateText: { on: 'Aan', off: 'Uit' } }));

      expect(getHost()).toHaveAttribute('text-off', 'Uit');
    });
  });

  describe('server HTML', () => {
    it('hydrates without a Vue warning', async () => {
      const { warnings } = await hydrateVue(createBoundSwitch({ initial: true }));

      expect(warnings).toEqual([]);
    });

    // The person may press the switch before the app hydrates.
    it('passes a press made before hydration on to the model', async () => {
      const component = createBoundSwitch();
      const container = document.createElement('div');
      document.body.append(container);
      container.innerHTML = await renderVueToString(component);
      await flush();
      (container.querySelector('input') as HTMLInputElement).click();

      const app = createSSRApp(component);
      app.mount(container);
      await flush();

      expect(getBound()).toBe('true');
      app.unmount();
    });

    it('switches after hydration', async () => {
      await hydrateVue(createBoundSwitch());

      await userEvent.click(screen.getByRole('switch'));

      expect(getBound()).toBe('true');
    });
  });
});
