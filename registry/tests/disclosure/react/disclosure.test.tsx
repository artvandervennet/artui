import { act, render } from '@testing-library/react';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Disclosure } from '../../../components/disclosure/react/disclosure';
import { flush, hydrate, renderServerHtml } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';

import type { DisclosureProps } from '../../../components/disclosure/react/disclosure';

function getHost(root: ParentNode = document): HTMLElement {
  return root.querySelector('artui-disclosure') as HTMLElement;
}

function getDetails(root: ParentNode = document): HTMLDetailsElement {
  return root.querySelector('details') as HTMLDetailsElement;
}

function getSummary(root: ParentNode = document): HTMLElement {
  return root.querySelector('summary') as HTMLElement;
}

function getButton(root: ParentNode = document): HTMLButtonElement {
  return root.querySelector('artui-disclosure > h3 > button') as HTMLButtonElement;
}

function getPanel(root: ParentNode = document): HTMLElement {
  return root.querySelector('artui-disclosure > h3 + div') as HTMLElement;
}

function parseServerHtml(html: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

// A real click: the browser toggles the <details> or runs the button's
// command, the element follows, and React flushes what the handlers changed.
// It waits for the element's first update first, as a user cannot click
// within the task that rendered the page.
async function userClick(element: HTMLElement): Promise<void> {
  await act(async () => {
    await flush();
    element.click();
    await flush();
    await flush();
  });
}

function Filters(props: Partial<DisclosureProps>) {
  return (
    <Disclosure summary="Show filters" {...(props as object)}>
      <p>Colour and size</p>
    </Disclosure>
  );
}

function HeadingFilters(props: Partial<DisclosureProps>) {
  return (
    <Disclosure summary="Filters" headingLevel={3} {...(props as object)}>
      <p>Colour and size</p>
    </Disclosure>
  );
}

// The parent keeps `open` in its own state and re-renders on every change.
function ControlledFilters({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen((current) => !current)}>
        Outside
      </button>
      <Disclosure
        summary="Show filters"
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          onOpenChange?.(next);
        }}
      >
        <p>Colour and size</p>
      </Disclosure>
    </>
  );
}

function Rerendering({ headingLevel }: { headingLevel?: 3 }) {
  const [count, setCount] = useState(0);
  return (
    <>
      <button type="button" className="rerender" onClick={() => setCount(count + 1)}>
        Renders {count}
      </button>
      {headingLevel ? (
        <Disclosure summary="Filters" headingLevel={headingLevel}>
          <p>Colour and size</p>
        </Disclosure>
      ) : (
        <Disclosure summary="Show filters">
          <p>Colour and size</p>
        </Disclosure>
      )}
    </>
  );
}

describe('Disclosure (React)', () => {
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
    it('renders the summary inside a <details> in <artui-disclosure>', () => {
      render(<Filters />);

      expect(document.querySelector('artui-disclosure > details > summary')).toHaveTextContent('Show filters');
    });

    it('renders the content after the summary', () => {
      render(<Filters />);

      expect(document.querySelector('details > summary + p')).toHaveTextContent('Colour and size');
    });

    it('starts closed', () => {
      render(<Filters />);

      expect(getDetails().open).toBe(false);
    });

    it('starts open with defaultOpen', () => {
      render(<Filters defaultOpen />);

      expect(getDetails().open).toBe(true);
    });

    it('passes name to the <details>, for an exclusive group', () => {
      render(<Filters name="filters" />);

      expect(getDetails()).toHaveAttribute('name', 'filters');
    });

    it('renders className on the host', () => {
      render(<Filters className="filters" />);

      expect(getHost()).toHaveClass('filters');
    });

    it('renders the closed wording in its own part', () => {
      render(<Filters summary="Show more" openSummary="Show less" />);

      expect(getSummary().querySelector('[data-artui-when="closed"]')).toHaveTextContent('Show more');
    });

    it('renders the open wording in its own part', () => {
      render(<Filters summary="Show more" openSummary="Show less" />);

      expect(getSummary().querySelector('[data-artui-when="open"]')).toHaveTextContent('Show less');
    });

    it('renders markup in the summary', () => {
      render(<Filters summary={<span className="name">Ana</span>} />);

      expect(getSummary().querySelector('.name')).toHaveTextContent('Ana');
    });

    it('reports no misuse for its own markup', async () => {
      render(<Filters summary="Show more" openSummary="Show less" />);
      await act(flush);

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('heading shape', () => {
    it('renders the button inside the heading level it is given', () => {
      render(<HeadingFilters />);

      expect(getButton()).toHaveTextContent('Filters');
    });

    it('points the button at the panel with the --toggle command', () => {
      render(<HeadingFilters />);

      expect(getButton()).toHaveAttribute('commandfor', getPanel().id);
    });

    it('marks the button collapsed', () => {
      render(<HeadingFilters />);

      expect(getButton()).toHaveAttribute('aria-expanded', 'false');
    });

    it('hides the closed panel with hidden="until-found" once the element runs', async () => {
      render(<HeadingFilters />);
      await act(flush);

      expect(getPanel()).toHaveAttribute('hidden', 'until-found');
    });

    it('opens the panel on click', async () => {
      render(<HeadingFilters />);

      await userClick(getButton());

      expect(getPanel()).not.toHaveAttribute('hidden');
    });

    it('reports a click to onOpenChange', async () => {
      const onOpenChange = vi.fn();
      render(<HeadingFilters onOpenChange={onOpenChange} />);

      await userClick(getButton());

      expect(onOpenChange).toHaveBeenCalledWith(true);
    });

    it('keeps the panel open the user opened when the parent re-renders', async () => {
      render(<Rerendering headingLevel={3} />);
      await userClick(getButton());

      await userClick(document.querySelector('.rerender') as HTMLElement);

      expect(getPanel()).not.toHaveAttribute('hidden');
    });

    it('keeps the panel closed the user closed when the parent re-renders', async () => {
      render(<Rerendering headingLevel={3} />);
      await userClick(getButton());
      await userClick(getButton());

      await userClick(document.querySelector('.rerender') as HTMLElement);

      expect(getPanel()).toHaveAttribute('hidden', 'until-found');
    });

    it('reports no misuse for its own markup', async () => {
      render(<HeadingFilters summary="Show more" openSummary="Show less" />);
      await act(flush);

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('uncontrolled', () => {
    it('reports an open by the user', async () => {
      const onOpenChange = vi.fn();
      render(<Filters onOpenChange={onOpenChange} />);

      await userClick(getSummary());

      expect(onOpenChange).toHaveBeenCalledWith(true);
    });

    it('keeps the <details> closed the user closed when the parent re-renders', async () => {
      render(<Rerendering />);
      await userClick(getSummary());
      await userClick(getSummary());

      await userClick(document.querySelector('.rerender') as HTMLElement);

      expect(getDetails().open).toBe(false);
    });

    it('ignores the change of a disclosure inside it', async () => {
      const onOpenChange = vi.fn();
      render(
        <Disclosure summary="Show filters" defaultOpen onOpenChange={onOpenChange}>
          <Disclosure summary="Show colours">
            <p>Red</p>
          </Disclosure>
        </Disclosure>,
      );

      await userClick(document.querySelectorAll('summary')[1] as HTMLElement);

      expect(onOpenChange).not.toHaveBeenCalled();
    });
  });

  describe('controlled', () => {
    it('opens the <details> when open becomes true', async () => {
      render(<ControlledFilters />);

      await userClick(document.querySelector('button') as HTMLElement);

      expect(getDetails().open).toBe(true);
    });

    it('does not report a change that open made', async () => {
      const onOpenChange = vi.fn();
      render(<ControlledFilters onOpenChange={onOpenChange} />);

      await userClick(document.querySelector('button') as HTMLElement);

      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('closes the <details> when open becomes false after the user opened it', async () => {
      render(<ControlledFilters />);
      await userClick(getSummary());

      await userClick(document.querySelector('button') as HTMLElement);

      expect(getDetails().open).toBe(false);
    });

    it('writes open on the host', () => {
      render(<Filters open onOpenChange={() => {}} />);

      expect(getHost()).toHaveAttribute('open');
    });
  });

  describe('server rendering', () => {
    it('renders a closed <details> into the server HTML', () => {
      const html = parseServerHtml(renderToString(<Filters />));

      expect(html.querySelector('artui-disclosure > details:not([open]) > summary')?.textContent).toBe('Show filters');
    });

    it('renders an open <details> for defaultOpen', () => {
      const html = parseServerHtml(renderToString(<Filters defaultOpen />));

      expect(html.querySelector('details[open]')).not.toBeNull();
    });

    it('renders the heading shape into the server HTML', () => {
      const html = parseServerHtml(renderToString(<HeadingFilters />));

      expect(html.querySelector('artui-disclosure > h3 > button[type="button"][command="--toggle"]')?.textContent).toBe('Filters');
    });

    it('hides the closed panel in the server HTML', () => {
      const html = parseServerHtml(renderToString(<HeadingFilters />));

      expect(getPanel(html).hasAttribute('hidden')).toBe(true);
    });

    it('renders open on the host for a controlled open disclosure', () => {
      const html = renderToString(<Filters open onOpenChange={() => {}} />);

      expect(html).toMatch(/^<artui-disclosure [^>]*open=""/);
    });

    it('hydrates without a warning', async () => {
      await hydrate(<Filters defaultOpen />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('hydrates the heading shape without a warning', async () => {
      await hydrate(<HeadingFilters />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('hydrates a controlled disclosure without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Filters open onOpenChange={() => {}} />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('keeps the server-rendered <details> through hydration', async () => {
      const ui = <Filters />;
      const container = await renderServerHtml(ui);
      const serverDetails = getDetails(container);

      await hydrate(ui, { container });

      expect(getDetails(container)).toBe(serverDetails);
    });
  });
});
