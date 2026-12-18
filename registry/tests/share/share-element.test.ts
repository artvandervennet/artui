import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/share/share-element';
import { flush, mount } from '../helpers';

import type { ArtuiShareElement, ShareDetail } from '../../components/share/share-element';

const ERROR = 'data-artui-error';
const PAGE = 'http://localhost:3000/';
const LIST = 'https://example.com/lists/kerst';
const NBSP = '\u00A0';

type ShareMock = ReturnType<typeof vi.fn<(data: ShareData) => Promise<void>>>;
type WriteMock = ReturnType<typeof vi.fn<(text: string) => Promise<void>>>;

/** Gives the browser a share sheet, as phones, Safari, Chrome and Edge have. */
function installShareSheet(result: () => Promise<void> = () => Promise.resolve()): ShareMock {
  const share = vi.fn<(data: ShareData) => Promise<void>>(result);
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  return share;
}

/** Gives the browser a clipboard; pass a rejection for a page without permission. */
function installClipboard(result: () => Promise<void> = () => Promise.resolve()): WriteMock {
  const writeText = vi.fn<(text: string) => Promise<void>>(result);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  return writeText;
}

/** A browser API call that fails with the DOMException `name`. */
function rejection(name: string): () => Promise<void> {
  return () => Promise.reject(new DOMException('Refused', name));
}

function share(attributes = '', button = '<button type="button">Share</button>'): string {
  return `<artui-share ${attributes}>${button}</artui-share>`;
}

async function mountShare(attributes = '', button?: string): Promise<ArtuiShareElement> {
  return mount<ArtuiShareElement>(share(attributes, button), 'artui-share');
}

async function press(host: HTMLElement): Promise<void> {
  host.querySelector('button')?.click();
  await flush();
}

function getStatus(host: HTMLElement): Element | null {
  return host.shadowRoot?.querySelector('[role="status"]') ?? null;
}

function getPart(host: HTMLElement, part: string): HTMLElement | null {
  return host.shadowRoot?.querySelector<HTMLElement>(`[part="${part}"]`) ?? null;
}

function getAddress(host: HTMLElement): HTMLInputElement {
  return getPart(host, 'address') as HTMLInputElement;
}

function recordShares(host: HTMLElement): ShareDetail[] {
  const details: ShareDetail[] = [];
  host.addEventListener('artui-share', (event) => details.push((event as CustomEvent<ShareDetail>).detail));
  return details;
}

describe('<artui-share>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'clipboard');
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  describe('state', () => {
    it('is "share" where the browser has a share sheet', async () => {
      installShareSheet();

      const host = await mountShare();

      expect(host).toHaveAttribute('data-state', 'share');
    });

    it('is "copy" where the browser has no share sheet', async () => {
      const host = await mountShare();

      expect(host).toHaveAttribute('data-state', 'copy');
    });

    it('is "copy" with copy-only, also where there is a share sheet', async () => {
      installShareSheet();

      const host = await mountShare('copy-only');

      expect(host).toHaveAttribute('data-state', 'copy');
    });

    it('is "share" again when copy-only is "false"', async () => {
      installShareSheet();

      const host = await mountShare('copy-only="false"');

      expect(host).toHaveAttribute('data-state', 'share');
    });
  });

  describe('sharing through the share sheet', () => {
    it('hands the url to the share sheet', async () => {
      const sheet = installShareSheet();
      const host = await mountShare(`url="${LIST}"`);

      await press(host);

      expect(sheet).toHaveBeenCalledWith({ url: LIST });
    });

    it('puts the url on a line under the text', async () => {
      const sheet = installShareSheet();
      const host = await mountShare(`url="${LIST}" text="Here is my wishlist."`);

      await press(host);

      expect(sheet).toHaveBeenCalledWith({ text: `Here is my wishlist.\n${LIST}` });
    });

    it('passes share-title as the title', async () => {
      const sheet = installShareSheet();
      const host = await mountShare(`url="${LIST}" share-title="Christmas list"`);

      await press(host);

      expect(sheet).toHaveBeenCalledWith({ url: LIST, title: 'Christmas list' });
    });

    it('resolves a path against the page', async () => {
      const sheet = installShareSheet();
      const host = await mountShare('url="/lists/kerst"');

      await press(host);

      expect(sheet).toHaveBeenCalledWith({ url: `${PAGE}lists/kerst` });
    });

    it('shares the canonical url without a url attribute', async () => {
      document.head.innerHTML = `<link rel="canonical" href="${LIST}">`;
      const sheet = installShareSheet();
      const host = await mountShare();

      await press(host);

      expect(sheet).toHaveBeenCalledWith({ url: LIST });
    });

    it('shares the page address without a url attribute or canonical link', async () => {
      const sheet = installShareSheet();
      const host = await mountShare();

      await press(host);

      expect(sheet).toHaveBeenCalledWith({ url: PAGE });
    });

    it('treats an empty url as no url', async () => {
      const sheet = installShareSheet();
      const host = await mountShare('url=""');

      await press(host);

      expect(sheet).toHaveBeenCalledWith({ url: PAGE });
    });

    it('fires artui-share with via "sheet" and the url', async () => {
      installShareSheet();
      const host = await mountShare(`url="${LIST}"`);
      const details = recordShares(host);

      await press(host);

      expect(details).toEqual([{ via: 'sheet', url: LIST }]);
    });

    it('does not copy when the user closes the sheet', async () => {
      installShareSheet(rejection('AbortError'));
      const writeText = installClipboard();
      const host = await mountShare();

      await press(host);

      expect(writeText).not.toHaveBeenCalled();
    });

    it('does not copy after a cancel that is not a DOMException', async () => {
      installShareSheet(() => Promise.reject(Object.assign(new Error('Share canceled'), { name: 'AbortError' })));
      const writeText = installClipboard();
      const host = await mountShare();

      await press(host);

      expect(writeText).not.toHaveBeenCalled();
    });

    it('fires no event when the user closes the sheet', async () => {
      installShareSheet(rejection('AbortError'));
      const host = await mountShare();
      const details = recordShares(host);

      await press(host);

      expect(details).toEqual([]);
    });

    it('copies the url when the share sheet fails', async () => {
      installShareSheet(rejection('NotAllowedError'));
      const writeText = installClipboard();
      const host = await mountShare(`url="${LIST}"`);

      await press(host);

      expect(writeText).toHaveBeenCalledWith(LIST);
    });

    it('copies the url when the browser cannot share it', async () => {
      installShareSheet();
      Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true });
      const writeText = installClipboard();
      const host = await mountShare(`url="${LIST}"`);

      await press(host);
      Reflect.deleteProperty(navigator, 'canShare');

      expect(writeText).toHaveBeenCalledWith(LIST);
    });

    it('ignores a second press while the sheet is open', async () => {
      const sheet = installShareSheet(() => new Promise<void>(() => {}));
      const host = await mountShare();

      await press(host);
      await press(host);

      expect(sheet).toHaveBeenCalledTimes(1);
    });
  });

  describe('copying', () => {
    it('copies the url where there is no share sheet', async () => {
      const writeText = installClipboard();
      const host = await mountShare(`url="${LIST}"`);

      await press(host);

      expect(writeText).toHaveBeenCalledWith(LIST);
    });

    it('copies with copy-only, also where there is a share sheet', async () => {
      const sheet = installShareSheet();
      installClipboard();
      const host = await mountShare('copy-only');

      await press(host);

      expect(sheet).not.toHaveBeenCalled();
    });

    it('is "copied" after copying', async () => {
      installClipboard();
      const host = await mountShare();

      await press(host);

      expect(host).toHaveAttribute('data-state', 'copied');
    });

    it('says "Link copied" in a status message', async () => {
      installClipboard();
      const host = await mountShare();

      await press(host);

      expect(getStatus(host)).toHaveTextContent('Link copied');
    });

    it('says copied-label in the status message', async () => {
      installClipboard();
      const host = await mountShare('copied-label="Link gekopieerd"');

      await press(host);

      expect(getStatus(host)).toHaveTextContent('Link gekopieerd');
    });

    it('keeps the status message out of the button', async () => {
      installClipboard();
      const host = await mountShare();

      await press(host);

      expect(host.querySelector('button')?.contains(getStatus(host))).toBe(false);
    });

    it('makes a repeated message differ, so VoiceOver says it again', async () => {
      installClipboard();
      const host = await mountShare();

      await press(host);
      await press(host);

      expect(getStatus(host)?.textContent).toBe(`Link copied${NBSP}`);
    });

    it('fires artui-share with via "clipboard"', async () => {
      installClipboard();
      const host = await mountShare(`url="${LIST}"`);
      const details = recordShares(host);

      await press(host);

      expect(details).toEqual([{ via: 'clipboard', url: LIST }]);
    });

    it('goes back to "copy" after three seconds', async () => {
      installClipboard();
      const host = await mountShare();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      host.querySelector('button')?.click();
      await vi.advanceTimersByTimeAsync(3000);

      expect(host).toHaveAttribute('data-state', 'copy');
    });

    it('is still "copied" just before three seconds', async () => {
      installClipboard();
      const host = await mountShare();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      host.querySelector('button')?.click();
      await vi.advanceTimersByTimeAsync(2999);

      expect(host).toHaveAttribute('data-state', 'copied');
    });

    it('stays "copied" for three seconds after the last of two presses', async () => {
      installClipboard();
      const host = await mountShare();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      host.querySelector('button')?.click();
      await vi.advanceTimersByTimeAsync(2000);
      host.querySelector('button')?.click();
      await vi.advanceTimersByTimeAsync(2000);

      expect(host).toHaveAttribute('data-state', 'copied');
    });

    it('empties the status message when it goes back', async () => {
      installClipboard();
      const host = await mountShare();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      host.querySelector('button')?.click();
      await vi.advanceTimersByTimeAsync(3000);

      expect(getStatus(host)).toHaveTextContent('');
    });

    it('stays "copied" when an attribute changes meanwhile', async () => {
      installClipboard();
      const host = await mountShare();
      await press(host);

      host.setAttribute('text', 'Here is my wishlist.');
      await flush();

      expect(host).toHaveAttribute('data-state', 'copied');
    });
  });

  describe('copying by hand', () => {
    it('shows the field when the clipboard refuses', async () => {
      installClipboard(rejection('NotAllowedError'));
      const host = await mountShare();

      await press(host);

      expect(getPart(host, 'manual')).not.toHaveAttribute('hidden');
    });

    it('shows the field where there is no clipboard', async () => {
      const host = await mountShare();

      await press(host);

      expect(getPart(host, 'manual')).not.toHaveAttribute('hidden');
    });

    it('hides the field before anything happened', async () => {
      const host = await mountShare();

      expect(getPart(host, 'manual')).toHaveAttribute('hidden');
    });

    it('puts the url in the field', async () => {
      const host = await mountShare(`url="${LIST}"`);

      await press(host);

      expect(getAddress(host)).toHaveValue(LIST);
    });

    it('makes the field read-only', async () => {
      const host = await mountShare();

      expect(getAddress(host)).toHaveAttribute('readonly');
    });

    it('moves focus to the field', async () => {
      const host = await mountShare();

      await press(host);

      expect(host.shadowRoot?.activeElement).toBe(getAddress(host));
    });

    it('selects the whole url', async () => {
      const host = await mountShare(`url="${LIST}"`);

      await press(host);

      const address = getAddress(host);
      expect([address.selectionStart, address.selectionEnd]).toEqual([0, LIST.length]);
    });

    it('labels the field "Copy this link"', async () => {
      const host = await mountShare();

      expect(getAddress(host).labels?.[0]).toHaveTextContent('Copy this link');
    });

    it('labels the field with manual-label', async () => {
      const host = await mountShare('manual-label="Kopieer deze link"');

      expect(getAddress(host).labels?.[0]).toHaveTextContent('Kopieer deze link');
    });

    it('is "manual" while the field shows', async () => {
      const host = await mountShare();

      await press(host);

      expect(host).toHaveAttribute('data-state', 'manual');
    });

    it('fires artui-share with via "manual"', async () => {
      const host = await mountShare(`url="${LIST}"`);
      const details = recordShares(host);

      await press(host);

      expect(details).toEqual([{ via: 'manual', url: LIST }]);
    });

    it('hides the field again after a later copy works', async () => {
      const host = await mountShare();
      await press(host);

      installClipboard();
      await press(host);

      expect(getPart(host, 'manual')).toHaveAttribute('hidden');
    });
  });

  describe('which presses count', () => {
    it('ignores a press the page cancelled', async () => {
      const writeText = installClipboard();
      const host = await mountShare();
      host.querySelector('button')?.addEventListener('click', (event) => event.preventDefault());

      await press(host);

      expect(writeText).not.toHaveBeenCalled();
    });

    it('ignores a press the page stopped at the button', async () => {
      const writeText = installClipboard();
      const host = await mountShare();
      host.querySelector('button')?.addEventListener('click', (event) => event.stopPropagation());

      await press(host);

      expect(writeText).not.toHaveBeenCalled();
    });

    it('ignores a button with aria-disabled="true"', async () => {
      const writeText = installClipboard();
      const host = await mountShare('', '<button type="button" aria-disabled="true">Share</button>');

      await press(host);

      expect(writeText).not.toHaveBeenCalled();
    });

    it('ignores a click beside the button', async () => {
      const writeText = installClipboard();
      const host = await mountShare('', '<button type="button">Share</button><p>Beside</p>');

      host.querySelector('p')?.click();
      await flush();

      expect(writeText).not.toHaveBeenCalled();
    });

    it('shares through a button nested deeper inside', async () => {
      const writeText = installClipboard();
      const host = await mountShare('', '<span><button type="button">Share</button></span>');

      await press(host);

      expect(writeText).toHaveBeenCalled();
    });

    it('shares on a click on an element inside the button', async () => {
      const writeText = installClipboard();
      const host = await mountShare('', '<button type="button"><span>Share</span></button>');

      host.querySelector('span')?.click();
      await flush();

      expect(writeText).toHaveBeenCalled();
    });
  });

  describe('methods', () => {
    it('share() resolves false without a share sheet', async () => {
      const host = await mountShare();

      await expect(host.share()).resolves.toBe(false);
    });

    it('share() does not copy when there is no sheet', async () => {
      const writeText = installClipboard();
      const host = await mountShare();

      await host.share();

      expect(writeText).not.toHaveBeenCalled();
    });

    it('share() resolves true after the sheet', async () => {
      installShareSheet();
      const host = await mountShare();

      await expect(host.share()).resolves.toBe(true);
    });

    it('copy() resolves true after copying', async () => {
      installClipboard();
      const host = await mountShare();

      await expect(host.copy()).resolves.toBe(true);
    });

    it('copy() resolves false when it could only show the field', async () => {
      const host = await mountShare();

      await expect(host.copy()).resolves.toBe(false);
    });
  });

  describe('removal', () => {
    it('stops its timer when it is removed', async () => {
      installClipboard();
      const host = await mountShare();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      host.querySelector('button')?.click();
      await vi.advanceTimersByTimeAsync(0);

      host.remove();

      expect(vi.getTimerCount()).toBe(0);
    });

    it('fires no event when it is removed while copying', async () => {
      let finishCopy = (): void => {};
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => new Promise<void>((resolve) => (finishCopy = resolve)) },
        configurable: true,
      });
      const host = await mountShare();
      const details = recordShares(host);
      await press(host);

      host.remove();
      finishCopy();
      await flush();

      expect(details).toEqual([]);
    });
  });

  describe('development checks', () => {
    it('reports a share without a button', async () => {
      const host = await mount('<artui-share><a href="/lists/kerst">Share</a></artui-share>', 'artui-share');

      expect(host.getAttribute(ERROR)).toMatch(/<button>/);
    });

    it('names WCAG 4.1.2 for a share without a button', async () => {
      await mount('<artui-share><span>Share</span></artui-share>', 'artui-share');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 4.1.2]'));
    });

    it('reports a button without a name', async () => {
      const host = await mountShare('', '<button type="button"><svg aria-hidden="true"></svg></button>');

      expect(host.getAttribute(ERROR)).toMatch(/no accessible name/);
    });

    it('reports a button with both text and aria-label', async () => {
      const host = await mountShare('', '<button type="button" aria-label="Share the list">Share</button>');

      expect(host.getAttribute(ERROR)).toMatch(/both text and aria-label/);
    });

    it('reports a url that is not a web address', async () => {
      const host = await mountShare('url="javascript:alert(1)"');

      expect(host.getAttribute(ERROR)).toMatch(/url="javascript:alert\(1\)"/);
    });

    it('reports a url that does not parse', async () => {
      const host = await mountShare('url="https://exa mple.com"');

      expect(host.getAttribute(ERROR)).toMatch(/is not a web address/);
    });

    it('shares nothing for a url that is not a web address', async () => {
      const writeText = installClipboard();
      const host = await mountShare('url="javascript:alert(1)"');

      await press(host);

      expect(writeText).not.toHaveBeenCalled();
    });

    it('reports wordings without a "copy" wording', async () => {
      const host = await mountShare(
        '',
        '<button type="button"><span data-artui-wording="share">Share</span><span data-artui-wording="copied">Copied</span></button>',
      );

      expect(host.getAttribute(ERROR)).toMatch(/data-artui-wording="copy"/);
    });

    it('reports a wording for a state that does not exist', async () => {
      const host = await mountShare(
        '',
        '<button type="button"><span data-artui-wording="copy">Copy link</span><span data-artui-wording="done">Done</span></button>',
      );

      expect(host.getAttribute(ERROR)).toMatch(/data-artui-wording="done"/);
    });

    it('reports an empty wording', async () => {
      const host = await mountShare(
        '',
        '<button type="button"><span data-artui-wording="copy">Copy link</span><span data-artui-wording="copied"> </span></button>',
      );

      expect(host.getAttribute(ERROR)).toMatch(/"copied" wording/);
    });

    it('reports nothing for a button with wordings', async () => {
      const host = await mountShare(
        `url="${LIST}"`,
        '<button type="button"><span data-artui-wording="share">Share</span><span data-artui-wording="copy">Copy link</span><span data-artui-wording="copied">Copied</span></button>',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for an icon button with aria-label', async () => {
      const host = await mountShare('', '<button type="button" aria-label="Share the list"><svg aria-hidden="true"></svg></button>');

      expect(host).not.toHaveAttribute(ERROR);
    });
  });
});
