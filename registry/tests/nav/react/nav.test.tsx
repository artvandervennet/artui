import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Nav } from '../../../components/nav/react/nav';
import { flush, hydrate, renderServerHtml } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';
import { installFakeObservers, reportIntersections } from '../fake-observers';

import type { ReactElement } from 'react';

interface MainNavProps {
  spy?: boolean;
  onOpenChange?: (open: boolean) => void;
  onCurrentChange?: (link: HTMLAnchorElement | null) => void;
}

function MainNav({ spy, onOpenChange, onCurrentChange }: MainNavProps): ReactElement {
  return (
    <>
      <Nav aria-label="Main" spy={spy} onOpenChange={onOpenChange} onCurrentChange={onCurrentChange} className="site-nav">
        <Nav.Toggle />
        <Nav.Links>
          <Nav.Item>
            <a href="#about">About</a>
          </Nav.Item>
          <Nav.Item>
            <a href="#work">Work</a>
          </Nav.Item>
          <Nav.Item fold>
            <button type="button">Log out</button>
          </Nav.Item>
        </Nav.Links>
      </Nav>
      <section id="about">About me</section>
      <section id="work">My work</section>
    </>
  );
}

function getToggle(): HTMLElement {
  return screen.getByRole('button', { name: 'Menu' });
}

describe('Nav (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    installFakeObservers();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a navigation landmark named by aria-label', async () => {
      render(<MainNav />);
      await flush();

      expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    });

    it('passes aria-labelledby to the <nav>', async () => {
      render(
        <>
          <h2 id="nav-title">Sections</h2>
          <Nav aria-labelledby="nav-title">
            <Nav.Links>
              <Nav.Item>
                <a href="#about">About</a>
              </Nav.Item>
            </Nav.Links>
          </Nav>
        </>,
      );
      await flush();

      expect(screen.getByRole('navigation', { name: 'Sections' })).toBeInTheDocument();
    });

    it('names the toggle "Menu" by default', async () => {
      render(<MainNav />);
      await flush();

      expect(getToggle()).toHaveAttribute('type', 'button');
    });

    it('takes the toggle name from its children', async () => {
      render(
        <Nav aria-label="Hoofdmenu">
          <Nav.Toggle>Menu openen</Nav.Toggle>
          <Nav.Links>
            <Nav.Item>
              <a href="/">Home</a>
            </Nav.Item>
          </Nav.Links>
        </Nav>,
      );
      await flush();

      expect(screen.getByRole('button', { name: 'Menu openen' })).toBeInTheDocument();
    });

    it('points the toggle at the links', async () => {
      render(<MainNav />);
      await flush();

      expect(getToggle()).toHaveAttribute('aria-controls', screen.getByRole('list').id);
    });

    it('marks a fold item with data-fold', async () => {
      render(<MainNav />);
      await flush();

      expect(screen.getByRole('button', { name: 'Log out' }).closest('li')).toHaveAttribute('data-fold');
    });

    it('writes spy on the host', async () => {
      const { container } = render(<MainNav spy />);
      await flush();

      expect(container.querySelector('artui-nav')).toHaveAttribute('spy');
    });

    it('puts className on the host', async () => {
      const { container } = render(<MainNav />);
      await flush();

      expect(container.querySelector('artui-nav')).toHaveClass('site-nav');
    });

    it('raises no development error on correct use', async () => {
      const { container } = render(<MainNav spy />);
      await flush();

      expect(container.querySelector('[data-artui-error]')).toBeNull();
    });

    it('throws when a part is rendered outside Nav', () => {
      expect(() => render(<Nav.Toggle />)).toThrow('<Nav.Toggle> must be rendered inside <Nav>');
    });
  });

  describe('events', () => {
    it('calls onOpenChange with true when the toggle opens the menu', async () => {
      const onOpenChange = vi.fn();
      render(<MainNav onOpenChange={onOpenChange} />);
      await flush();

      await userEvent.click(getToggle());

      expect(onOpenChange).toHaveBeenLastCalledWith(true);
    });

    it('ignores an open change that bubbles up from a nested element', async () => {
      const onOpenChange = vi.fn();
      render(<MainNav onOpenChange={onOpenChange} />);
      await flush();

      screen
        .getByRole('list')
        .dispatchEvent(new CustomEvent('artui-open-change', { detail: { open: true }, bubbles: true }));

      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('calls onCurrentChange with the link of the section in view', async () => {
      const onCurrentChange = vi.fn();
      render(<MainNav spy onCurrentChange={onCurrentChange} />);
      await flush();

      reportIntersections([[document.getElementById('work') as HTMLElement, true]]);

      expect(onCurrentChange).toHaveBeenCalledWith(screen.getByRole('link', { name: 'Work' }));
    });
  });

  describe('server rendering', () => {
    it('renders the toggle before the links', () => {
      const html = renderToString(<MainNav />);

      expect(html.indexOf('command="--toggle"')).toBeLessThan(html.indexOf('<ul'));
    });

    it('renders the toggle closed', () => {
      const html = renderToString(<MainNav />);

      expect(html).toContain('aria-expanded="false"');
    });

    it('hydrates the upgraded server HTML without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<MainNav spy />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates the upgraded server HTML without a console error', async () => {
      await hydrate(<MainNav spy />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    // The first sections are often in view before React hydrates: a link the
    // element marked current then would differ from the server HTML.
    it('hydrates without a console error when a section is in view before hydration', async () => {
      const container = await renderServerHtml(<MainNav spy />);
      reportIntersections([[document.getElementById('about') as HTMLElement, true]]);

      await hydrate(<MainNav spy />, { container });

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('hydrates without a console error when the menu opened before hydration', async () => {
      const container = await renderServerHtml(<MainNav />);
      screen.getByRole('button', { name: 'Menu' }).click();
      await flush();

      await hydrate(<MainNav />, { container });

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('starts spying once hydrated', async () => {
      await hydrate(<MainNav spy />);

      reportIntersections([[document.getElementById('work') as HTMLElement, true]]);

      expect(screen.getByRole('link', { name: 'Work' })).toHaveAttribute('aria-current', 'location');
    });
  });
});
