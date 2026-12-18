import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Share } from '../../../components/share/react/share';
import { flush, hydrate } from '../../helpers';

import type { ArtuiShareElement, ShareDetail } from '../../../components/share/share-element';

const LIST = 'https://example.com/lists/kerst';
const WORDINGS = { share: 'Share', copy: 'Copy link', copied: 'Copied' } as const;
const ICON = <svg data-testid="icon" />;

function installClipboard(): ReturnType<typeof vi.fn<(text: string) => Promise<void>>> {
  const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  return writeText;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-share') as HTMLElement;
}

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('Share', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    Reflect.deleteProperty(navigator, 'clipboard');
    document.body.innerHTML = '';
  });

  describe('the button', () => {
    it('renders a button named by its text', async () => {
      render(<Share url={LIST}>Share the list</Share>);
      await flush();

      expect(screen.getByRole('button', { name: 'Share the list' })).toBeInTheDocument();
    });

    it('renders type="button", so it never submits a form', async () => {
      render(<Share url={LIST}>Share the list</Share>);
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('names an icon button with aria-label', async () => {
      render(<Share url={LIST} aria-label="Share the list" icon={ICON} />);
      await flush();

      expect(screen.getByRole('button', { name: 'Share the list' })).toBeInTheDocument();
    });

    it('hides the icon from screen readers', async () => {
      render(<Share url={LIST} icon={ICON}>Share the list</Share>);
      await flush();

      expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('puts className on the button', async () => {
      render(<Share url={LIST} className="primary">Share the list</Share>);
      await flush();

      expect(screen.getByRole('button')).toHaveClass('artui-share-button', 'primary');
    });

    it('passes other attributes to the button', async () => {
      render(<Share url={LIST} aria-disabled="true">Share the list</Share>);
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
    });

    it('reports nothing on correct use', async () => {
      render(<Share url={LIST} wordings={WORDINGS} />);
      await flush();

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('wordings', () => {
    it('renders one element per wording', async () => {
      render(<Share url={LIST} wordings={WORDINGS} />);
      await flush();

      const states = [...getHost().querySelectorAll('[data-artui-wording]')].map((wording) =>
        wording.getAttribute('data-artui-wording'),
      );
      expect(states).toEqual(['share', 'copy', 'copied']);
    });

    it('leaves out the share wording when there is none', async () => {
      render(<Share url={LIST} copyOnly wordings={{ copy: 'Copy link', copied: 'Copied' }} />);
      await flush();

      expect(getHost().querySelector('[data-artui-wording="share"]')).toBeNull();
    });

    it('puts a per-state icon inside its wording', async () => {
      render(<Share url={LIST} wordings={WORDINGS} wordingIcons={{ copied: <svg data-testid="check" /> }} />);
      await flush();

      expect(screen.getByTestId('check').closest('[data-artui-wording]')).toHaveAttribute('data-artui-wording', 'copied');
    });

    it('hides a per-state icon from screen readers', async () => {
      render(<Share url={LIST} wordings={WORDINGS} wordingIcons={{ copied: <svg data-testid="check" /> }} />);
      await flush();

      expect(screen.getByTestId('check').parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('puts the wording text in each wording', async () => {
      render(<Share url={LIST} wordings={WORDINGS} />);
      await flush();

      expect(getHost().querySelector('[data-artui-wording="copied"]')).toHaveTextContent('Copied');
    });
  });

  describe('attributes on the element', () => {
    it('writes url', async () => {
      render(<Share url={LIST}>Share the list</Share>);
      await flush();

      expect(getHost()).toHaveAttribute('url', LIST);
    });

    it('writes text', async () => {
      render(<Share url={LIST} text="Here is my wishlist.">Share the list</Share>);
      await flush();

      expect(getHost()).toHaveAttribute('text', 'Here is my wishlist.');
    });

    it('writes shareTitle as share-title', async () => {
      render(<Share url={LIST} shareTitle="Christmas list">Share the list</Share>);
      await flush();

      expect(getHost()).toHaveAttribute('share-title', 'Christmas list');
    });

    it('writes copyOnly as copy-only', async () => {
      render(<Share url={LIST} copyOnly>Copy link</Share>);
      await flush();

      expect(getHost()).toHaveAttribute('copy-only', '');
    });

    it('writes copiedLabel as copied-label', async () => {
      render(<Share url={LIST} copiedLabel="Link gekopieerd">Deel</Share>);
      await flush();

      expect(getHost()).toHaveAttribute('copied-label', 'Link gekopieerd');
    });

    it('writes manualLabel as manual-label', async () => {
      render(<Share url={LIST} manualLabel="Kopieer deze link">Deel</Share>);
      await flush();

      expect(getHost()).toHaveAttribute('manual-label', 'Kopieer deze link');
    });
  });

  describe('sharing', () => {
    it('calls onShare with how the link went out', async () => {
      installClipboard();
      const onShare = vi.fn<(detail: ShareDetail) => void>();
      render(<Share url={LIST} onShare={onShare}>Share the list</Share>);
      await flush();

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(onShare).toHaveBeenCalledWith({ via: 'clipboard', url: LIST });
    });

    it('does not copy when onClick cancels the press', async () => {
      const writeText = installClipboard();
      render(
        <Share url={LIST} onClick={(event) => event.preventDefault()}>
          Share the list
        </Share>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(writeText).not.toHaveBeenCalled();
    });

    it('does not copy while aria-disabled is "true"', async () => {
      const writeText = installClipboard();
      render(
        <Share url={LIST} aria-disabled="true">
          Share the list
        </Share>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(writeText).not.toHaveBeenCalled();
    });

    it('gives ref the element, whose copy() copies', async () => {
      const writeText = installClipboard();
      const ref = createRef<ArtuiShareElement>();
      render(
        <Share ref={ref} url={LIST}>
          Share the list
        </Share>,
      );
      await flush();

      await ref.current?.copy();

      expect(writeText).toHaveBeenCalledWith(LIST);
    });
  });

  describe('server rendering', () => {
    it('renders the button into the server HTML', () => {
      const html = renderToString(<Share url={LIST}>Share the list</Share>);

      expect(parse(html).querySelector('artui-share > button')?.textContent).toBe('Share the list');
    });

    it('renders every wording into the server HTML', () => {
      const html = renderToString(<Share url={LIST} wordings={WORDINGS} />);

      expect(parse(html).querySelectorAll('[data-artui-wording]')).toHaveLength(3);
    });

    it('renders no data-state into the server HTML', () => {
      const html = renderToString(<Share url={LIST}>Share the list</Share>);

      expect(parse(html).querySelector('artui-share')?.hasAttribute('data-state')).toBe(false);
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Share url={LIST} wordings={WORDINGS} />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates without a mismatch warning', async () => {
      await hydrate(<Share url={LIST} wordings={WORDINGS} />);

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});
