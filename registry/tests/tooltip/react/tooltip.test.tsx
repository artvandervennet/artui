import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Tooltip } from '../../../components/tooltip/react/tooltip';
import { flush, hydrate, renderServerHtml } from '../../helpers';
import { POPOVER_OPEN, installPlatformShims } from '../../platform-shims';

import type { ReactElement } from 'react';

function BoldButton(): ReactElement {
  return (
    <Tooltip kind="label" text="Bold">
      <button type="button">
        <svg aria-hidden="true" viewBox="0 0 20 20" />
      </button>
    </Tooltip>
  );
}

function SaveButton(): ReactElement {
  return (
    <Tooltip kind="description" text="Saves a draft">
      <button type="button">Save</button>
    </Tooltip>
  );
}

function getTooltip(): HTMLElement {
  return document.querySelector('[role="tooltip"]') as HTMLElement;
}

async function renderTooltip(ui: ReactElement): Promise<void> {
  render(ui);
  await flush();
}

describe('Tooltip (React)', () => {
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
      await renderTooltip(<BoldButton />);

      expect(screen.getByRole('button')).toHaveAccessibleName('Bold');
    });

    it('describes the control with the text with kind="description"', async () => {
      await renderTooltip(<SaveButton />);

      expect(screen.getByRole('button')).toHaveAccessibleDescription('Saves a draft');
    });

    it('keeps an aria-describedby the control already has', async () => {
      await renderTooltip(
        <>
          <Tooltip kind="description" text="Saves a draft" id="save-tip">
            <button type="button" aria-describedby="save-hint">
              Save
            </button>
          </Tooltip>
          <p id="save-hint">Ctrl+S</p>
        </>,
      );

      expect(screen.getByRole('button')).toHaveAttribute('aria-describedby', 'save-hint save-tip');
    });

    it('gives the tooltip the id prop', async () => {
      await renderTooltip(
        <Tooltip kind="label" text="Bold" id="bold-tip">
          <button type="button" />
        </Tooltip>,
      );

      expect(screen.getByRole('button')).toHaveAttribute('aria-labelledby', 'bold-tip');
    });

    it('renders the text as a manual popover', async () => {
      await renderTooltip(<BoldButton />);

      expect(getTooltip()).toHaveAttribute('popover', 'manual');
    });

    it('puts className on the tooltip', async () => {
      await renderTooltip(
        <Tooltip kind="label" text="Bold" className="tip">
          <button type="button" />
        </Tooltip>,
      );

      expect(getTooltip()).toHaveClass('artui-tooltip', 'tip');
    });

    it('reports no misuse for a correct tooltip', async () => {
      await renderTooltip(<BoldButton />);

      expect(document.querySelector('artui-tooltip')).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('behaviour', () => {
    it('opens on focus', async () => {
      await renderTooltip(<BoldButton />);

      await userEvent.tab();

      expect(getTooltip()).toHaveAttribute(POPOVER_OPEN);
    });

    it('keeps the control\'s own onClick', async () => {
      const onClick = vi.fn();
      await renderTooltip(
        <Tooltip kind="description" text="Saves a draft">
          <button type="button" onClick={onClick}>
            Save
          </button>
        </Tooltip>,
      );

      await userEvent.click(screen.getByRole('button'));

      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  describe('server rendering', () => {
    it('names the control in the server HTML, before any script', () => {
      const container = document.createElement('div');
      container.innerHTML = renderToString(<BoldButton />);
      document.body.append(container);

      expect(container.querySelector('button')).toHaveAccessibleName('Bold');
    });

    it('keeps the server HTML as it is when the element upgrades', async () => {
      const html = renderToString(<SaveButton />);

      const container = await renderServerHtml(<SaveButton />);

      expect(container.innerHTML).toBe(html);
    });

    it('hydrates server HTML without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<BoldButton />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates server HTML without a console error', async () => {
      await hydrate(<SaveButton />);

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});
