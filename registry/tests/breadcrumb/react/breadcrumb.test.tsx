import { act, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Breadcrumb } from '../../../components/breadcrumb/react/breadcrumb';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';

function Trail({ markCurrent = true, collapse = false }: { markCurrent?: boolean; collapse?: boolean }): ReactElement {
  return (
    <Breadcrumb aria-label="Breadcrumb" collapse={collapse} className="trail">
      <Breadcrumb.Item href="/">Home</Breadcrumb.Item>
      <Breadcrumb.Item href="/guides" className="step">
        Guides
      </Breadcrumb.Item>
      <Breadcrumb.Item href="/guides/paint" current={markCurrent}>
        Paint
      </Breadcrumb.Item>
    </Breadcrumb>
  );
}

function getHost(): HTMLElement {
  return document.querySelector('artui-breadcrumb') as HTMLElement;
}

describe('Breadcrumb (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a navigation landmark named by aria-label', async () => {
      render(<Trail />);
      await flush();

      expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    });

    it('passes aria-labelledby to the <nav>', async () => {
      render(
        <>
          <h2 id="trail-title">You are here</h2>
          <Breadcrumb aria-labelledby="trail-title">
            <Breadcrumb.Item href="/">Home</Breadcrumb.Item>
            <Breadcrumb.Item href="/guides">Guides</Breadcrumb.Item>
          </Breadcrumb>
        </>,
      );
      await flush();

      expect(screen.getByRole('navigation', { name: 'You are here' })).toBeInTheDocument();
    });

    it('puts the items in an ordered list', async () => {
      render(<Trail />);
      await flush();

      expect(screen.getByRole('list').localName).toBe('ol');
    });

    it('renders each item as a link to its href', async () => {
      render(<Trail />);
      await flush();

      expect(screen.getByRole('link', { name: 'Guides' })).toHaveAttribute('href', '/guides');
    });

    it('marks the current item with aria-current="page"', async () => {
      render(<Trail />);
      await flush();

      expect(screen.getByRole('link', { name: 'Paint' })).toHaveAttribute('aria-current', 'page');
    });

    it('leaves the current page to the element when no item is marked', async () => {
      render(<Trail markCurrent={false} />);
      await flush();

      expect(screen.getByRole('link', { name: 'Paint' })).toHaveAttribute('aria-current', 'page');
    });

    it('puts collapse on the host', async () => {
      render(<Trail collapse />);
      await flush();

      expect(getHost()).toHaveAttribute('collapse');
    });

    it('puts className on the host', async () => {
      render(<Trail />);
      await flush();

      expect(getHost()).toHaveClass('trail');
    });

    it("puts an item's className on its <li>", async () => {
      render(<Trail />);
      await flush();

      expect(screen.getByRole('link', { name: 'Guides' }).parentElement).toHaveClass('step');
    });

    it('renders a trail the element accepts', async () => {
      render(<Trail />);
      await flush();

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });

    it('throws when an item is rendered outside a Breadcrumb', () => {
      expect(() => render(<Breadcrumb.Item href="/">Home</Breadcrumb.Item>)).toThrow('<Breadcrumb>');
    });
  });

  describe('server rendering', () => {
    it('renders the landmark, the list and the links into the server HTML', () => {
      const html = renderToString(<Trail />);

      expect(html).toBe(
        '<artui-breadcrumb class="trail"><nav aria-label="Breadcrumb"><ol>' +
          '<li><a href="/">Home</a></li>' +
          '<li class="step"><a href="/guides">Guides</a></li>' +
          '<li><a href="/guides/paint" aria-current="page">Paint</a></li>' +
          '</ol></nav></artui-breadcrumb>',
      );
    });

    it('hydrates without a console error when the element marked the current page first', async () => {
      await hydrate(<Trail markCurrent={false} />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('keeps the mark of the element through hydration', async () => {
      await hydrate(<Trail markCurrent={false} />);

      expect(screen.getByRole('link', { name: 'Paint' })).toHaveAttribute('aria-current', 'page');
    });

    it('keeps the mark of the element through a re-render', async () => {
      const { root } = await hydrate(<Trail markCurrent={false} />);

      await act(async () => {
        root.render(<Trail markCurrent={false} collapse />);
      });
      await flush();

      expect(screen.getByRole('link', { name: 'Paint' })).toHaveAttribute('aria-current', 'page');
    });
  });
});
