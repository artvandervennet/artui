import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';

import Button from '../../../components/button/vue/button.vue';
import Tooltip from '../../../components/tooltip/vue/tooltip.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

function getHost(): HTMLElement {
  return document.querySelector('artui-button') as HTMLElement;
}

describe('Button (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('the button', () => {
    it('renders a button named by its label', async () => {
      await mountVue(() => h(Button, { label: 'Save' }));

      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    });

    it('renders no aria-pressed without pressed, so it stays a plain button', async () => {
      await mountVue(() => h(Button, { label: 'Save' }));

      expect(screen.getByRole('button')).not.toHaveAttribute('aria-pressed');
    });

    it('renders type="button" by default', async () => {
      await mountVue(() => h(Button, { label: 'Save' }));

      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('renders the type it is given', async () => {
      await mountVue(() => h(Button, { label: 'Save', type: 'submit' }));

      expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
    });

    it('names an icon button with aria-label', async () => {
      await mountVue(() => h(Button, { 'aria-label': 'Delete list' }, { icon: () => h('svg') }));

      expect(screen.getByRole('button', { name: 'Delete list' })).toBeInTheDocument();
    });

    it('hides the icon slot from screen readers', async () => {
      await mountVue(() => h(Button, { label: 'Delete' }, { icon: () => h('svg', { id: 'trash' }) }));

      expect(document.getElementById('trash')?.parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('puts class on the button', async () => {
      await mountVue(() => h(Button, { label: 'Save', class: 'primary' }));

      expect(screen.getByRole('button')).toHaveClass('artui-button', 'primary');
    });

    it('runs @click on a press', async () => {
      const onClick = vi.fn();
      await mountVue(() => h(Button, { label: 'Save', onClick }));

      await userEvent.click(screen.getByRole('button'));

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('reports nothing on correct use', async () => {
      await mountVue(() => h(Button, { 'aria-label': 'Delete list' }, { icon: () => h('svg') }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });

    it('logs no Vue warning', async () => {
      const { warnings } = await mountVue(() => h(Button, { label: 'Save', pending: true }));

      expect(warnings).toEqual([]);
    });
  });

  describe('pending', () => {
    it('marks the button aria-disabled', async () => {
      await mountVue(() => h(Button, { label: 'Save', pending: true }));

      expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
    });

    it('marks the host pending', async () => {
      await mountVue(() => h(Button, { label: 'Save', pending: true }));

      expect(getHost()).toHaveAttribute('pending');
    });

    it('does not run @click', async () => {
      const onClick = vi.fn();
      await mountVue(() => h(Button, { label: 'Save', pending: true, onClick }));

      await userEvent.click(screen.getByRole('button'));

      expect(onClick).not.toHaveBeenCalled();
    });

    it('drops aria-disabled when pending ends', async () => {
      const pending = ref(true);
      await mountVue(() => h(Button, { label: 'Save', pending: pending.value }));

      pending.value = false;
      await nextTick();
      await flush();

      expect(screen.getByRole('button')).not.toHaveAttribute('aria-disabled');
    });

    it('announces pending-label when pending begins', async () => {
      const pending = ref(false);
      await mountVue(() => h(Button, { label: 'Save', pending: pending.value, pendingLabel: 'Saving draft' }));

      pending.value = true;
      await nextTick();
      await flush();
      await flush();

      expect(getHost().shadowRoot?.querySelector('[role="status"]')).toHaveTextContent('Saving draft');
    });
  });

  describe('disabled', () => {
    it('disables the button natively', async () => {
      await mountVue(() => h(Button, { label: 'Save', disabled: true }));

      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('marks a focusable disabled button aria-disabled', async () => {
      await mountVue(() => h(Button, { label: 'Save', disabled: true, focusableWhenDisabled: true }));

      expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
    });

    it('keeps a focusable disabled button out of the disabled state', async () => {
      await mountVue(() => h(Button, { label: 'Save', disabled: true, focusableWhenDisabled: true }));

      expect(screen.getByRole('button')).toBeEnabled();
    });

    it('does not run @click on a focusable disabled button', async () => {
      const onClick = vi.fn();
      await mountVue(() => h(Button, { label: 'Save', disabled: true, focusableWhenDisabled: true, onClick }));

      await userEvent.click(screen.getByRole('button'));

      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('in a Tooltip', () => {
    it('takes its name from a label tooltip it points at', async () => {
      await mountVue(() =>
        h(
          Tooltip,
          { kind: 'label', text: 'Delete list', id: 'delete-tip' },
          { default: () => h(Button, { 'aria-labelledby': 'delete-tip' }, { icon: () => h('svg') }) },
        ),
      );

      expect(screen.getByRole('button')).toHaveAccessibleName('Delete list');
    });

    it('logs no error as the trigger of a label tooltip', async () => {
      await mountVue(() =>
        h(
          Tooltip,
          { kind: 'label', text: 'Delete list', id: 'delete-tip' },
          { default: () => h(Button, { 'aria-labelledby': 'delete-tip' }, { icon: () => h('svg') }) },
        ),
      );

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('takes its description from a description tooltip', async () => {
      await mountVue(() =>
        h(
          Tooltip,
          { kind: 'description', text: 'Removes the list for everyone' },
          { default: () => h(Button, { label: 'Delete' }) },
        ),
      );

      expect(screen.getByRole('button')).toHaveAccessibleDescription('Removes the list for everyone');
    });
  });

  describe('hydration', () => {
    it('hydrates without a warning', async () => {
      const { warnings } = await hydrateVue(() =>
        h(Button, { 'aria-label': 'Delete list', pending: true, pendingLabel: 'Saving' }, { icon: () => h('svg') }),
      );

      expect(warnings).toEqual([]);
    });

    it('logs no hydration mismatch', async () => {
      await hydrateVue(() => h(Button, { label: 'Save', disabled: true, focusableWhenDisabled: true }));

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});
