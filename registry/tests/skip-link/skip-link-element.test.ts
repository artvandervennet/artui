import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/skip-link/skip-link-element';
import { mount } from '../helpers';

const ERROR = 'data-artui-error';
const SKIP = '<artui-skip-link><a id="skip" href="#main">Skip to main content</a></artui-skip-link>';
const HEADER = '<header><nav aria-label="Main"><a id="home" href="/">Home</a></nav></header>';
const MAIN = '<main id="main"><h1>Title</h1><a id="in-main" href="/more">More</a></main>';

function page(skip = SKIP, before = ''): string {
  return `${before}${skip}${HEADER}${MAIN}`;
}

function byId(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement;
}

describe('<artui-skip-link>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // jsdom lays nothing out: every element counts as rendered.
    HTMLElement.prototype.checkVisibility = () => true;
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
    document.body.innerHTML = '';
    history.replaceState(null, '', location.pathname);
  });

  describe('following the link', () => {
    it('makes a target that cannot take focus focusable for the move', async () => {
      await mount(page(), 'artui-skip-link');

      byId('skip').click();

      expect(byId('main')).toHaveAttribute('tabindex', '-1');
    });

    it('takes the tabindex back when focus leaves the target', async () => {
      await mount(page(), 'artui-skip-link');
      byId('skip').click();
      byId('main').focus();

      byId('in-main').focus();

      expect(byId('main')).not.toHaveAttribute('tabindex');
    });

    it('takes the tabindex back when the target never got focus', async () => {
      await mount(page(), 'artui-skip-link');
      byId('skip').click();

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(byId('main')).not.toHaveAttribute('tabindex');
    });

    it('leaves the tabindex of a target that can take focus alone', async () => {
      await mount(page(SKIP, '').replace('<main id="main">', '<main id="main" tabindex="-1">'), 'artui-skip-link');
      byId('skip').click();
      byId('main').focus();

      byId('in-main').focus();

      expect(byId('main')).toHaveAttribute('tabindex', '-1');
    });

    it('leaves the target alone on a click that opens a new tab', async () => {
      await mount(page(), 'artui-skip-link');

      byId('skip').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }));

      expect(byId('main')).not.toHaveAttribute('tabindex');
    });
  });

  describe('development checks', () => {
    it('accepts a skip link that comes first', async () => {
      const host = await mount(page(), 'artui-skip-link');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('does not warn about a skip link that comes first', async () => {
      await mount(page(), 'artui-skip-link');

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('accepts a second skip link right after the first', async () => {
      await mount(
        page(`<artui-skip-link><a href="#search">Skip to search</a></artui-skip-link>${SKIP}<search id="search"></search>`),
        'artui-skip-link',
      );

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('ignores what is not in the Tab order before the skip link', async () => {
      await mount(page(SKIP, '<a href="/hidden" tabindex="-1">Hidden</a><button type="button" disabled>Off</button>'), 'artui-skip-link');

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('warns about a link before the skip link', async () => {
      await mount(page(SKIP, '<a href="/">Logo</a>'), 'artui-skip-link');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 2.4.1]'));
    });

    it('warns about a positive tabindex that Tab reaches first', async () => {
      await mount(page().replace('<a id="home" href="/">', '<a id="home" href="/" tabindex="1">'), 'artui-skip-link');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('"Home"'));
    });

    it('reports a host without a link', async () => {
      const host = await mount(page('<artui-skip-link>Skip to main content</artui-skip-link>'), 'artui-skip-link');

      expect(host.getAttribute(ERROR)).toContain('<a href="#main">');
    });

    it('reports two links in one host', async () => {
      const host = await mount(
        page('<artui-skip-link><a href="#main">Skip to main content</a><a href="#main">Skip again</a></artui-skip-link>'),
        'artui-skip-link',
      );

      expect(host.getAttribute(ERROR)).toContain('its own <artui-skip-link>');
    });

    it('reports an href that is not a fragment of this page', async () => {
      const host = await mount(page(SKIP.replace('#main', '/main')), 'artui-skip-link');

      expect(host.getAttribute(ERROR)).toContain('href="/main"');
    });

    it('reports an empty fragment', async () => {
      const host = await mount(page(SKIP.replace('#main', '#')), 'artui-skip-link');

      expect(host.getAttribute(ERROR)).toContain('href="#"');
    });

    it('reports a target that does not exist', async () => {
      await mount(page(SKIP.replace('#main', '#content')), 'artui-skip-link');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 2.4.1]'));
    });

    it('checks the target again when the skip link takes focus', async () => {
      const host = await mount(SKIP + HEADER, 'artui-skip-link');
      document.body.insertAdjacentHTML('beforeend', MAIN);

      byId('skip').focus();

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a link without text', async () => {
      await mount(page('<artui-skip-link><a href="#main"></a></artui-skip-link>'), 'artui-skip-link');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 4.1.2]'));
    });

    it('reports a text that does not say where it leads', async () => {
      const host = await mount(page(SKIP.replace('Skip to main content', 'Skip')), 'artui-skip-link');

      expect(host.getAttribute(ERROR)).toContain('"Skip"');
    });
  });
});
