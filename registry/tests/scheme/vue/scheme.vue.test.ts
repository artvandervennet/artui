import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h } from 'vue';

import Scheme from '../../../components/scheme/vue/scheme.vue';
import SchemeChoice from '../../../components/scheme/vue/scheme-choice.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';
import { resetPage, useJsdomStorage } from '../scheme-helpers';

function getRoot(): HTMLElement {
  return document.documentElement;
}

// What the <head> script has done before the page hydrates.
function rememberDark(): void {
  localStorage.setItem('artui-scheme', 'dark');
  getRoot().setAttribute('data-scheme', 'dark');
}

describe('Scheme (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    useJsdomStorage();
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    resetPage();
  });

  describe('Scheme', () => {
    it('renders a button named after the current and next scheme', async () => {
      await mountVue(() => h(Scheme));

      expect(screen.getByRole('button')).toHaveAccessibleName('Colour scheme: System. Switch to Light.');
    });

    it('switches the page on a press', async () => {
      await mountVue(() => h(Scheme));

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(getRoot()).toHaveAttribute('data-scheme', 'light');
    });

    it('emits scheme-change with the new scheme', async () => {
      const handleChange = vi.fn();
      await mountVue(() => h(Scheme, { onSchemeChange: handleChange }));

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(handleChange).toHaveBeenCalledWith('light');
    });

    it('takes its sentence from button-label', async () => {
      await mountVue(() => h(Scheme, { buttonLabel: 'Thema {scheme}, kies {next}' }));

      expect(screen.getByRole('button')).toHaveAccessibleName('Thema System, kies Light');
    });

    it('shows the scheme names it is given', async () => {
      await mountVue(() => h(Scheme, { autoLabel: 'Systeem' }));

      expect(screen.getByRole('button')).toHaveTextContent('Systeem');
    });

    it('remembers the choice with remember', async () => {
      await mountVue(() => h(Scheme, { remember: true }));

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(localStorage.getItem('artui-scheme')).toBe('light');
    });

    it('puts class on the host', async () => {
      const { container } = await mountVue(() => h(Scheme, { class: 'site-scheme' }));

      expect(container.querySelector('artui-scheme')).toHaveClass('site-scheme');
    });

    it('raises no development report', async () => {
      const { container } = await mountVue(() => h(Scheme));

      expect(container.querySelector('[data-artui-error]')).toBeNull();
    });

    it('resolves without a Vue warning', async () => {
      const { warnings } = await mountVue(() => h(Scheme));

      expect(warnings).toEqual([]);
    });
  });

  describe('SchemeChoice', () => {
    it('renders a radio group named by legend', async () => {
      await mountVue(() => h(SchemeChoice, { legend: 'Colour scheme' }));

      expect(screen.getByRole('group', { name: 'Colour scheme' })).toBeInTheDocument();
    });

    it('checks the radio of the current scheme', async () => {
      getRoot().setAttribute('data-scheme', 'light');

      await mountVue(() => h(SchemeChoice, { legend: 'Colour scheme' }));

      expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    });

    it('switches the page with the arrow keys', async () => {
      await mountVue(() => h(SchemeChoice, { legend: 'Colour scheme' }));

      await userEvent.click(screen.getByRole('radio', { name: 'System' }));
      await userEvent.keyboard('{ArrowDown}');
      await flush();

      expect(getRoot()).toHaveAttribute('data-scheme', 'light');
    });

    it('emits scheme-change with the chosen scheme', async () => {
      const handleChange = vi.fn();
      await mountVue(() => h(SchemeChoice, { legend: 'Colour scheme', onSchemeChange: handleChange }));

      await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
      await flush();

      expect(handleChange).toHaveBeenCalledWith('dark');
    });

    it('stays in step with a Scheme button', async () => {
      await mountVue(() => [h(Scheme), h(SchemeChoice, { legend: 'Colour scheme' })]);

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    });

    it('raises no development report', async () => {
      const { container } = await mountVue(() => h(SchemeChoice, { legend: 'Colour scheme' }));

      expect(container.querySelector('[data-artui-error]')).toBeNull();
    });
  });

  describe('hydration with a remembered scheme', () => {
    it('hydrates the button without a warning', async () => {
      rememberDark();

      const { warnings } = await hydrateVue(() => h(Scheme, { remember: true }));

      expect(warnings).toEqual([]);
    });

    it('keeps the remembered scheme in the button name after hydration', async () => {
      rememberDark();

      await hydrateVue(() => h(Scheme, { remember: true }));
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleName('Colour scheme: Dark. Switch to System.');
    });

    it('hydrates the choice without a warning', async () => {
      rememberDark();

      const { warnings } = await hydrateVue(() => h(SchemeChoice, { legend: 'Colour scheme', remember: true }));

      expect(warnings).toEqual([]);
    });

    it('keeps the remembered radio checked after hydration', async () => {
      rememberDark();

      await hydrateVue(() => h(SchemeChoice, { legend: 'Colour scheme', remember: true }));
      await flush();

      expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    });

    it('logs no hydration mismatch', async () => {
      rememberDark();

      await hydrateVue(() => [h(Scheme, { remember: true }), h(SchemeChoice, { legend: 'Colour scheme', remember: true })]);

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});
