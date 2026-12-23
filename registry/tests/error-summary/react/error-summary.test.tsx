import { act, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ErrorSummary } from '../../../components/error-summary/react/error-summary';
import { flush, hydrate } from '../../helpers';

import type { ErrorSummaryError } from '../../../components/error-summary/react/error-summary';

const EMAIL_ERROR: ErrorSummaryError = { href: '#email', message: 'Enter your email address' };

function getHost(): HTMLElement {
  return document.querySelector('artui-error-summary') as HTMLElement;
}

function Form({ errors }: { errors?: ErrorSummaryError[] }) {
  return (
    <form id="signup">
      <ErrorSummary heading="There is a problem" errors={errors} />
      <label htmlFor="email">Email address</label>
      <input id="email" name="email" />
    </form>
  );
}

describe('ErrorSummary (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders the heading as an h2', async () => {
      render(<Form />);
      await flush();

      expect(screen.getByRole('heading', { level: 2, name: 'There is a problem' })).toBeInTheDocument();
    });

    it('renders the heading at headingLevel', async () => {
      render(
        <form>
          <ErrorSummary heading="There is a problem" headingLevel={3} />
          <input aria-label="Name" />
        </form>,
      );
      await flush();

      expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
    });

    it('renders each error as a link to its field', async () => {
      render(<Form errors={[EMAIL_ERROR]} />);
      await flush();

      expect(screen.getByRole('link', { name: 'Enter your email address' })).toHaveAttribute('href', '#email');
    });

    it('passes for to the element', async () => {
      render(
        <>
          <ErrorSummary heading="There is a problem" for="signup" />
          <form id="signup">
            <input aria-label="Name" />
          </form>
        </>,
      );
      await flush();

      expect(getHost()).toHaveAttribute('for', 'signup');
    });

    it('puts className on the host', async () => {
      render(
        <form>
          <ErrorSummary heading="There is a problem" className="page-errors" />
          <input aria-label="Name" />
        </form>,
      );
      await flush();

      expect(getHost()).toHaveClass('page-errors');
    });

    it('renders the server HTML the element reads', () => {
      const html = renderToString(<ErrorSummary heading="There is a problem" for="signup" errors={[EMAIL_ERROR]} />);

      expect(html).toBe(
        '<artui-error-summary for="signup"><h2>There is a problem</h2><ul><li><a href="#email">Enter your email address</a></li></ul></artui-error-summary>',
      );
    });

    it('passes the element checks', async () => {
      render(<Form errors={[EMAIL_ERROR]} />);
      await flush();

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('errors from the server', () => {
    it('takes focus when errors arrive', async () => {
      const { rerender } = render(<Form />);
      await flush();

      rerender(<Form errors={[EMAIL_ERROR]} />);
      await flush();

      expect(document.activeElement).toBe(getHost());
    });

    it('hydrates without a mismatch', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Form errors={[EMAIL_ERROR]} />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('lets React remove the errors it rendered', async () => {
      const { rerender } = render(<Form errors={[EMAIL_ERROR]} />);
      await flush();

      await act(async () => rerender(<Form errors={[]} />));

      expect(screen.queryAllByRole('link')).toHaveLength(0);
    });
  });
});
