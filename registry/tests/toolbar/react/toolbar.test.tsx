import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Button } from '../../../components/button/react/button';
import { Toggle } from '../../../components/toggle/react/toggle';
import { Toolbar } from '../../../components/toolbar/react/toolbar';
import { flush, hydrate, renderServerHtml } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';

import type { ToolbarOrientation } from '../../../components/toolbar/toolbar-element';

function Formatting({ orientation }: { orientation?: ToolbarOrientation }) {
  return (
    <Toolbar aria-label="Formatting" orientation={orientation} className="editor-tools">
      <Toolbar.Group aria-label="Style">
        <Toggle>Bold</Toggle>
        <Toggle>Italic</Toggle>
      </Toolbar.Group>
      <Toolbar.Separator />
      <Button>Copy</Button>
    </Toolbar>
  );
}

function getHost(root: ParentNode = document): HTMLElement {
  return root.querySelector('artui-toolbar') as HTMLElement;
}

function getTabIndexes(root: ParentNode = document): (string | null)[] {
  return Array.from(getHost(root).querySelectorAll('button'), (control) => control.getAttribute('tabindex'));
}

async function settle(): Promise<void> {
  await act(async () => {
    await flush();
  });
}

describe('Toolbar (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    HTMLElement.prototype.checkVisibility = () => true;
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders role="toolbar" on the host into the server HTML', () => {
      const container = document.createElement('div');
      container.innerHTML = renderToString(<Formatting />);

      expect(getHost(container)).toHaveAttribute('role', 'toolbar');
    });

    it('names the toolbar', async () => {
      render(<Formatting />);
      await settle();

      expect(screen.getByRole('toolbar', { name: 'Formatting' })).toBe(getHost());
    });

    it('names the toolbar by aria-labelledby', async () => {
      render(
        <>
          <h2 id="tools-heading">Tools</h2>
          <Toolbar aria-labelledby="tools-heading">
            <Button>Cut</Button>
            <Button>Copy</Button>
            <Button>Paste</Button>
          </Toolbar>
        </>,
      );
      await settle();

      expect(screen.getByRole('toolbar', { name: 'Tools' })).toBe(getHost());
    });

    it('renders aria-orientation="horizontal" by default', () => {
      const container = document.createElement('div');
      container.innerHTML = renderToString(<Formatting />);

      expect(getHost(container)).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it('writes a vertical orientation on the element', async () => {
      render(<Formatting orientation="vertical" />);
      await settle();

      expect(getHost()).toHaveAttribute('orientation', 'vertical');
    });

    it('renders a named group', async () => {
      render(<Formatting />);
      await settle();

      expect(screen.getByRole('group', { name: 'Style' })).toBeInTheDocument();
    });

    it('renders a vertical separator in a horizontal toolbar', () => {
      const container = document.createElement('div');
      container.innerHTML = renderToString(<Formatting />);

      expect(container.querySelector('[role="separator"]')).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('renders a horizontal separator in a vertical toolbar', () => {
      const container = document.createElement('div');
      container.innerHTML = renderToString(<Formatting orientation="vertical" />);

      expect(container.querySelector('[role="separator"]')).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it('puts class on the element', async () => {
      render(<Formatting />);
      await settle();

      expect(getHost()).toHaveClass('editor-tools');
    });

    it('throws when a separator is rendered outside a Toolbar', () => {
      expect(() => renderToString(<Toolbar.Separator />)).toThrow('must be rendered inside <Toolbar>');
    });
  });

  describe('keyboard', () => {
    it('makes the first control the only Tab stop once mounted', async () => {
      render(<Formatting />);
      await settle();

      expect(getTabIndexes()).toEqual(['0', '-1', '-1']);
    });

    it('moves focus from a toggle to the next with ArrowRight', async () => {
      render(<Formatting />);
      await settle();
      const user = userEvent.setup();

      screen.getByRole('button', { name: 'Bold' }).focus();
      await user.keyboard('{ArrowRight}');

      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Italic' }));
    });

    it('moves focus out of a group to the button after the separator', async () => {
      render(<Formatting />);
      await settle();
      const user = userEvent.setup();

      screen.getByRole('button', { name: 'Italic' }).focus();
      await user.keyboard('{ArrowRight}');

      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Copy' }));
    });
  });

  describe('server rendering and hydration', () => {
    it('leaves the server HTML of the controls alone until hydrated', async () => {
      const container = await renderServerHtml(<Formatting />);

      expect(getTabIndexes(container)).toEqual([null, null, null]);
    });

    it('hydrates server HTML without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Formatting />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates server HTML without changing any server-rendered attribute', async () => {
      await hydrate(<Formatting />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('sets the Tab stop after hydration', async () => {
      const { container } = await hydrate(<Formatting />);
      await settle();

      expect(getTabIndexes(container)).toEqual(['0', '-1', '-1']);
    });
  });
});
