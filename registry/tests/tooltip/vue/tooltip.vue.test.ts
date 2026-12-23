import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, ref } from 'vue';

import Tooltip from '../../../components/tooltip/vue/tooltip.vue';
import { flush } from '../../helpers';
import { POPOVER_OPEN, installPlatformShims } from '../../platform-shims';
import { hydrateVue, mountVue } from '../../vue-helpers';

const ICON = () => h('svg', { 'aria-hidden': 'true', viewBox: '0 0 20 20' });

function boldButton() {
  return h(Tooltip, { kind: 'label', text: 'Bold' }, { default: () => h('button', { type: 'button' }, [ICON()]) });
}

function saveButton(buttonProps: Record<string, unknown> = {}) {
  return h(Tooltip, { kind: 'description', text: 'Saves a draft' }, { default: () =>
    h('button', { type: 'button', ...buttonProps }, 'Save'), });
}

function getTooltip(): HTMLElement {
  return document.querySelector('[role="tooltip"]') as HTMLElement;
}

describe('Tooltip (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('names the control after the text with kind="label"', async () => {
      await mountVue(boldButton);

      expect(screen.getByRole('button')).toHaveAccessibleName('Bold');
    });

    it('describes the control with the text with kind="description"', async () => {
      await mountVue(() => saveButton());

      expect(screen.getByRole('button')).toHaveAccessibleDescription('Saves a draft');
    });

    it('keeps an aria-describedby the control already has', async () => {
      await mountVue(() =>
        h(Tooltip, { kind: 'description', text: 'Saves a draft', id: 'save-tip' }, { default: () =>
          h('button', { type: 'button', 'aria-describedby': 'save-hint' }, 'Save'), }),
      );

      expect(screen.getByRole('button')).toHaveAttribute('aria-describedby', 'save-hint save-tip');
    });

    it('gives the tooltip the id prop', async () => {
      await mountVue(() => h(Tooltip, { kind: 'label', text: 'Bold', id: 'bold-tip' }, { default: () => h('button', { type: 'button' }) }));

      expect(screen.getByRole('button')).toHaveAttribute('aria-labelledby', 'bold-tip');
    });

    it('renders the text as a manual popover', async () => {
      await mountVue(boldButton);

      expect(getTooltip()).toHaveAttribute('popover', 'manual');
    });

    it('puts class on the tooltip', async () => {
      await mountVue(() => h(Tooltip, { kind: 'label', text: 'Bold', class: 'tip' }, { default: () => h('button', { type: 'button' }) }));

      expect(getTooltip()).toHaveClass('artui-tooltip', 'tip');
    });

    it('reports no misuse for a correct tooltip', async () => {
      await mountVue(boldButton);

      expect(document.querySelector('artui-tooltip')).not.toHaveAttribute('data-artui-error');
    });

    it('follows a change of kind', async () => {
      const kind = ref<'label' | 'description'>('description');
      await mountVue(() =>
        h(Tooltip, { kind: kind.value, text: 'Bold' }, { default: () => h('button', { type: 'button', 'aria-label': 'Bold text' }) }),
      );

      kind.value = 'label';
      await flush();

      expect(screen.getByRole('button')).not.toHaveAttribute('aria-describedby');
    });
  });

  describe('behaviour', () => {
    it('opens on focus', async () => {
      await mountVue(boldButton);

      await userEvent.tab();

      expect(getTooltip()).toHaveAttribute(POPOVER_OPEN);
    });

    it("keeps the control's own click listener", async () => {
      const onClick = vi.fn();
      await mountVue(() => saveButton({ onClick }));

      await userEvent.click(screen.getByRole('button'));

      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  describe('hydration', () => {
    it('hydrates server HTML without a warning', async () => {
      const { warnings } = await hydrateVue(boldButton);

      expect(warnings).toEqual([]);
    });
  });
});
