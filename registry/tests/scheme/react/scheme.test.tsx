import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Scheme } from '../../../components/scheme/react/scheme';
import { flush, hydrate } from '../../helpers';
import { resetPage, useJsdomStorage } from '../scheme-helpers';

function getRoot(): HTMLElement {
  return document.documentElement;
}

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

// What the <head> script has done before the page hydrates.
function rememberDark(): void {
  localStorage.setItem('artui-scheme', 'dark');
  getRoot().setAttribute('data-scheme', 'dark');
}

describe('Scheme (React)', () => {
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
      render(<Scheme />);
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleName('Colour scheme: System. Switch to Light.');
    });

    it('switches the page on a press', async () => {
      render(<Scheme />);
      await flush();

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(getRoot()).toHaveAttribute('data-scheme', 'light');
    });

    it('switches the page with Enter', async () => {
      render(<Scheme />);
      await flush();

      screen.getByRole('button').focus();
      await userEvent.keyboard('{Enter}');
      await flush();

      expect(getRoot()).toHaveAttribute('data-scheme', 'light');
    });

    it('calls onSchemeChange with the new scheme', async () => {
      const handleChange = vi.fn();
      render(<Scheme onSchemeChange={handleChange} />);
      await flush();

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(handleChange).toHaveBeenCalledWith('light');
    });

    it('takes its sentence from buttonLabel', async () => {
      render(<Scheme buttonLabel="Thema {scheme}, kies {next}" />);
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleName('Thema System, kies Light');
    });

    it('shows the scheme names it is given', async () => {
      render(<Scheme autoLabel="Systeem" />);
      await flush();

      expect(screen.getByRole('button')).toHaveTextContent('Systeem');
    });

    it('remembers the choice with remember', async () => {
      render(<Scheme remember />);
      await flush();

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(localStorage.getItem('artui-scheme')).toBe('light');
    });

    it('writes the attribute it is given', async () => {
      render(<Scheme attribute="data-mode" />);
      await flush();

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(getRoot()).toHaveAttribute('data-mode', 'light');
    });

    it('puts className on the host', async () => {
      const { container } = render(<Scheme className="site-scheme" />);
      await flush();

      expect(container.querySelector('artui-scheme')).toHaveClass('site-scheme');
    });

    it('raises no development report', async () => {
      const { container } = render(<Scheme />);
      await flush();

      expect(container.querySelector('[data-artui-error]')).toBeNull();
    });
  });

  describe('Scheme.Choice', () => {
    it('renders a radio group named by legend', async () => {
      render(<Scheme.Choice legend="Colour scheme" />);
      await flush();

      expect(screen.getByRole('group', { name: 'Colour scheme' })).toBeInTheDocument();
    });

    it('checks the radio of the current scheme', async () => {
      getRoot().setAttribute('data-scheme', 'light');

      render(<Scheme.Choice legend="Colour scheme" />);
      await flush();

      expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    });

    it('switches the page with the arrow keys', async () => {
      render(<Scheme.Choice legend="Colour scheme" />);
      await flush();

      await userEvent.click(screen.getByRole('radio', { name: 'System' }));
      await userEvent.keyboard('{ArrowDown}');
      await flush();

      expect(getRoot()).toHaveAttribute('data-scheme', 'light');
    });

    it('calls onSchemeChange with the chosen scheme', async () => {
      const handleChange = vi.fn();
      render(<Scheme.Choice legend="Colour scheme" onSchemeChange={handleChange} />);
      await flush();

      await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
      await flush();

      expect(handleChange).toHaveBeenCalledWith('dark');
    });

    it('stays in step with a Scheme button', async () => {
      render(
        <>
          <Scheme />
          <Scheme.Choice legend="Colour scheme" />
        </>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    });

    it('raises no development report', async () => {
      const { container } = render(<Scheme.Choice legend="Colour scheme" />);
      await flush();

      expect(container.querySelector('[data-artui-error]')).toBeNull();
    });
  });

  describe('server rendering', () => {
    it('renders the button into the server HTML', () => {
      const html = parse(renderToString(<Scheme />));

      expect(html.querySelector('artui-scheme > button[type="button"]')).not.toBeNull();
    });

    it('renders every scheme name into the server HTML', () => {
      const html = parse(renderToString(<Scheme />));

      expect(html.querySelectorAll('[data-artui-when]')).toHaveLength(3);
    });

    it('renders the fieldset and three radios into the server HTML', () => {
      const html = parse(renderToString(<Scheme.Choice legend="Colour scheme" />));

      expect(html.querySelectorAll('fieldset > label > input[type="radio"]')).toHaveLength(3);
    });

    it('renders the host attributes into the server HTML', () => {
      const html = parse(renderToString(<Scheme remember storageKey="site-scheme" />));

      expect(html.querySelector('artui-scheme')?.getAttribute('storage-key')).toBe('site-scheme');
    });
  });

  describe('hydration with a remembered scheme', () => {
    it('hydrates the button without a recoverable error', async () => {
      rememberDark();
      const onRecoverableError = vi.fn();

      await hydrate(<Scheme remember />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates the button without a mismatch warning', async () => {
      rememberDark();

      await hydrate(<Scheme remember />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('keeps the remembered scheme in the button name after hydration', async () => {
      rememberDark();

      await hydrate(<Scheme remember />);
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleName('Colour scheme: Dark. Switch to System.');
    });

    it('hydrates the choice without a recoverable error', async () => {
      rememberDark();
      const onRecoverableError = vi.fn();

      await hydrate(<Scheme.Choice legend="Colour scheme" remember />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates the choice without a mismatch warning', async () => {
      rememberDark();

      await hydrate(<Scheme.Choice legend="Colour scheme" remember />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('keeps the remembered radio checked after hydration', async () => {
      rememberDark();

      await hydrate(<Scheme.Choice legend="Colour scheme" remember />);
      await flush();

      expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    });
  });
});
