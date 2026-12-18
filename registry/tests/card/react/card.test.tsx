import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Card } from '../../../components/card/react/card';
import { flush, hydrate } from '../../helpers';

function ProjectCard({ className }: { className?: string }) {
  return (
    <Card className={className}>
      <h3>
        <Card.Link href="#solid-notes">Solid notes</Card.Link>
      </h3>
      <p>A notes app that keeps your data in your own pod.</p>
      <p>
        Made with <a href="#art">Art</a>
      </p>
    </Card>
  );
}

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

// Vitest leaves CSS imports out of jsdom; without card.css the element would
// report the card as unpositioned.
const CARD_CSS = readFileSync(resolve(import.meta.dirname, '../../../components/card/card.css'), 'utf8');

describe('Card', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const style = document.createElement('style');
    style.textContent = CARD_CSS;
    document.head.append(style);
    window.location.hash = '';
  });

  afterEach(async () => {
    await flush();
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it('renders the content inside <artui-card>', () => {
    render(<ProjectCard />);

    expect(screen.getByText('A notes app that keeps your data in your own pod.').parentElement?.localName).toBe('artui-card');
  });

  it('marks Card.Link as the link the card follows', () => {
    render(<ProjectCard />);

    expect(screen.getByRole('link', { name: 'Solid notes' })).toHaveAttribute('data-card-link');
  });

  it('puts className on the card element', () => {
    render(<ProjectCard className="project" />);

    expect(document.querySelector('artui-card')).toHaveClass('project');
  });

  it('passes link attributes to the <a>', () => {
    render(
      <Card>
        <h3>
          <Card.Link href="https://example.com/solid-notes" target="_blank" rel="me">
            Solid notes
          </Card.Link>
        </h3>
      </Card>,
    );

    expect(screen.getByRole('link', { name: 'Solid notes' })).toHaveAttribute('rel', 'me');
  });

  it('forwards a ref to the <a>', () => {
    const ref = createRef<HTMLAnchorElement>();

    render(
      <Card>
        <h3>
          <Card.Link ref={ref} href="#solid-notes">
            Solid notes
          </Card.Link>
        </h3>
      </Card>,
    );

    expect(ref.current?.localName).toBe('a');
  });

  it('keeps a click on another link inside the card', async () => {
    render(<ProjectCard />);
    await flush();

    await userEvent.click(screen.getByRole('link', { name: 'Art' }));
    await flush();

    expect(window.location.hash).toBe('#art');
  });

  it('leaves the card out of the Tab order', async () => {
    render(<ProjectCard />);
    await flush();

    await userEvent.tab();

    expect(screen.getByRole('link', { name: 'Solid notes' })).toHaveFocus();
  });

  it('throws when Card.Link is rendered outside a Card', () => {
    expect(() => render(<Card.Link href="#solid-notes">Solid notes</Card.Link>)).toThrow(
      '[artui] <Card.Link> must be rendered inside <Card>.',
    );
  });

  it('warns about a vague name that only shows up at runtime', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const name: string = 'Read more';
    render(
      <Card>
        <h3>Solid notes</h3>
        <Card.Link href="#solid-notes">{name as 'Solid notes'}</Card.Link>
      </Card>,
    );
    await flush();

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 2.4.4]: The card link is named "Read more"'));
  });

  describe('server rendering', () => {
    it('renders the card and its link into the server HTML', () => {
      const html = parse(renderToString(<ProjectCard />));

      expect(html.querySelector('artui-card h3 > a[href="#solid-notes"][data-card-link]')?.textContent).toBe('Solid notes');
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<ProjectCard className="project" />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates without a warning', async () => {
      await hydrate(<ProjectCard className="project" />);

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});
