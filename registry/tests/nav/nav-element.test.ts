import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/nav/nav-element';
import { flush, mount } from '../helpers';
import { installPlatformShims } from '../platform-shims';
import {
  FakeIntersectionObserver,
  installFakeObservers,
  reportInView,
  reportIntersections,
  reportResize,
} from './fake-observers';

const ERROR = 'data-artui-error';
const TOGGLE = '<button type="button" id="toggle" commandfor="menu" command="--toggle">Menu</button>';
const LIST = `<ul id="menu">
  <li><a id="about-link" href="#about">About</a></li>
  <li><a id="work-link" href="#work">Work</a></li>
  <li data-fold><button type="button" id="log-out">Log out</button></li>
</ul>`;
const SECTIONS = '<section id="about">About</section><section id="work">Work</section>';

interface PageParts {
  host?: string;
  nav?: string;
  toggle?: string;
  list?: string;
}

function page({ host = '', nav = 'aria-label="Main"', toggle = TOGGLE, list = LIST }: PageParts = {}): string {
  return `
    <artui-nav ${host}><nav ${nav}>${toggle}${list}</nav></artui-nav>
    <button type="button" id="outside">Elsewhere</button>
    ${SECTIONS}`;
}

/** The toggle hidden by CSS: the links are not folded away. */
const WIDE_TOGGLE = TOGGLE.replace('<button', '<button style="display: none"');

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

async function openMenu(): Promise<void> {
  byId('toggle').click();
  await flush();
}

function pressKey(key: string, target: EventTarget = document.activeElement ?? document.body): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

/** Puts the viewport `top` pixels down a page `height` pixels tall, as jsdom lays nothing out. */
function scrollPageTo(top: number, height = 2000): void {
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true });
  Object.defineProperty(window, 'scrollY', { value: top, configurable: true });
  window.dispatchEvent(new Event('scroll'));
}

/** Waits until the page counts as having stopped scrolling. */
async function settleScroll(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 200));
}

/** A dialog outside the nav, opened the way showModal does: it is open and its button has focus. */
function openDialog(): void {
  byId('confirm').setAttribute('open', '');
  byId('ok').focus();
}

/** Closes the dialog the way the browser does when the element focus went back to cannot take it. */
function closeDialog(): void {
  byId('confirm').removeAttribute('open');
  byId('ok').blur();
  byId('confirm').dispatchEvent(new Event('close'));
}

// jsdom keeps scrollY on the window itself, so a test puts the original back.
const SCROLL_Y = Object.getOwnPropertyDescriptor(window, 'scrollY') as PropertyDescriptor;

const DIALOG = '<dialog id="confirm"><button type="button" id="ok">OK</button></dialog>';

function recordEvents<T>(host: HTMLElement, type: string): T[] {
  const details: T[] = [];
  host.addEventListener(type, (event) => details.push((event as CustomEvent<T>).detail));
  return details;
}

describe('<artui-nav>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    installFakeObservers();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document.documentElement, 'scrollHeight');
    Object.defineProperty(window, 'scrollY', SCROLL_Y);
    document.body.innerHTML = '';
  });

  describe('a row too long for the bar', () => {
    it('scrolls a control that takes focus at the clipped end into view', async () => {
      vi.stubGlobal('matchMedia', () => ({ matches: true }));
      await mount(page({ toggle: WIDE_TOGGLE }), 'artui-nav');
      const list = byId('menu');
      // jsdom lays nothing out: a 100px row holding 200px, with Log out past its end.
      Object.defineProperty(list, 'scrollWidth', { value: 200 });
      Object.defineProperty(list, 'clientWidth', { value: 100 });
      list.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: 0, width: 100, height: 44 });
      byId('log-out').getBoundingClientRect = () => DOMRect.fromRect({ x: 98, y: 0, width: 50, height: 44 });
      let scrolledBy = 0;
      list.scrollBy = ((options: ScrollToOptions) => {
        scrolledBy += options.left ?? 0;
      }) as typeof list.scrollBy;

      byId('log-out').focus();

      expect(scrolledBy).toBe(73);
    });
  });

  describe('folding', () => {
    it('marks the host folded while the toggle is displayed', async () => {
      const host = await mount(page(), 'artui-nav');

      expect(host).toHaveAttribute('data-folded');
    });

    it('does not mark the host folded while CSS hides the toggle', async () => {
      const host = await mount(page({ toggle: WIDE_TOGGLE }), 'artui-nav');

      expect(host).not.toHaveAttribute('data-folded');
    });

    it('does not mark a nav without a toggle folded', async () => {
      const host = await mount(page({ toggle: '' }), 'artui-nav');

      expect(host).not.toHaveAttribute('data-folded');
    });

    it('makes the folded, closed links inert', async () => {
      await mount(page(), 'artui-nav');

      expect(byId('menu')).toHaveAttribute('inert');
    });

    it('leaves the links reachable when they are not folded', async () => {
      await mount(page({ toggle: WIDE_TOGGLE }), 'artui-nav');

      expect(byId('menu')).not.toHaveAttribute('inert');
    });

    it('points aria-controls of the toggle at the links', async () => {
      await mount(page(), 'artui-nav');

      expect(byId('toggle')).toHaveAttribute('aria-controls', 'menu');
    });

    it('starts with aria-expanded="false" on the toggle', async () => {
      await mount(page(), 'artui-nav');

      expect(byId('toggle')).toHaveAttribute('aria-expanded', 'false');
    });

    it('unfolds when the toggle stops being displayed', async () => {
      const host = await mount(page(), 'artui-nav');

      byId('toggle').style.display = 'none';
      reportResize(byId('toggle'));
      await flush();

      expect(host).not.toHaveAttribute('data-folded');
    });

    it('unfolds on a window resize too', async () => {
      const host = await mount(page(), 'artui-nav');

      byId('toggle').style.display = 'none';
      window.dispatchEvent(new Event('resize'));
      await flush();

      expect(host).not.toHaveAttribute('data-folded');
    });

    it('leaves a --toggle button nested in the links to its own component', async () => {
      const list = '<ul id="menu"><li><a href="#about">About</a></li><li><button type="button" commandfor="more" command="--toggle">More</button><div id="more">Extra</div></li></ul>';
      await mount(page({ toggle: '', list }), 'artui-nav');

      expect(byId('more')).not.toHaveAttribute('inert');
    });

    it('drops a data-open the server HTML carried', async () => {
      const host = await mount(page({ host: 'data-open' }), 'artui-nav');

      expect(host).not.toHaveAttribute('data-open');
    });
  });

  describe('opening', () => {
    it('opens on a press of the toggle', async () => {
      const host = await mount(page(), 'artui-nav');

      await openMenu();

      expect(host).toHaveAttribute('data-open');
    });

    it('sets aria-expanded="true" on the toggle when open', async () => {
      await mount(page(), 'artui-nav');

      await openMenu();

      expect(byId('toggle')).toHaveAttribute('aria-expanded', 'true');
    });

    it('takes inert off the links when open', async () => {
      await mount(page(), 'artui-nav');

      await openMenu();

      expect(byId('menu')).not.toHaveAttribute('inert');
    });

    it('leaves focus on the toggle, so Tab moves on into the links', async () => {
      await mount(page(), 'artui-nav');
      byId('toggle').focus();

      await openMenu();

      expect(byId('toggle')).toHaveFocus();
    });

    it('closes on a second press of the toggle', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();

      await openMenu();

      expect(host).not.toHaveAttribute('data-open');
    });

    it('fires artui-open-change with open true', async () => {
      const host = await mount(page(), 'artui-nav');
      const events = recordEvents<{ open: boolean }>(host, 'artui-open-change');

      await openMenu();

      expect(events).toEqual([{ open: true }]);
    });

    it('does not open while the links are not folded', async () => {
      const host = await mount(page({ toggle: WIDE_TOGGLE }), 'artui-nav');

      await openMenu();

      expect(host).not.toHaveAttribute('data-open');
    });
  });

  describe('closing', () => {
    it('closes on a click on a link inside', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();

      byId('about-link').click();
      await flush();

      expect(host).not.toHaveAttribute('data-open');
    });

    it('closes on a press of an action marked data-fold', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();

      byId('log-out').click();
      await flush();

      expect(host).not.toHaveAttribute('data-open');
    });

    it('returns focus to the toggle after a press of a data-fold action', async () => {
      await mount(page(), 'artui-nav');
      await openMenu();
      byId('log-out').focus();

      byId('log-out').click();
      await flush();

      expect(byId('toggle')).toHaveFocus();
    });

    it('leaves focus in a dialog a data-fold action opened', async () => {
      await mount(`${page()}${DIALOG}`, 'artui-nav');
      byId('log-out').addEventListener('click', openDialog);
      await openMenu();
      byId('log-out').focus();

      byId('log-out').click();
      await flush();

      expect(byId('ok')).toHaveFocus();
    });

    it('returns focus to the toggle when a dialog a data-fold action opened closes', async () => {
      await mount(`${page()}${DIALOG}`, 'artui-nav');
      byId('log-out').addEventListener('click', openDialog);
      await openMenu();
      byId('log-out').focus();
      byId('log-out').click();
      await flush();

      closeDialog();

      expect(byId('toggle')).toHaveFocus();
    });

    it('leaves focus in a dialog opened by a later click handler', async () => {
      await mount(`${page()}${DIALOG}`, 'artui-nav');
      document.addEventListener('click', (event) => {
        if (event.target === byId('log-out')) openDialog();
      });
      await openMenu();
      byId('log-out').focus();

      byId('log-out').click();
      await flush();

      expect(byId('ok')).toHaveFocus();
    });

    it('returns focus to the toggle when a dialog opened by a later click handler closes', async () => {
      await mount(`${page()}${DIALOG}`, 'artui-nav');
      // Where React and Vue handle clicks: after the nav has seen the click.
      document.addEventListener('click', (event) => {
        if (event.target === byId('log-out')) openDialog();
      });
      await openMenu();
      byId('log-out').focus();
      byId('log-out').click();
      await flush();

      closeDialog();

      expect(byId('toggle')).toHaveFocus();
    });

    it('returns focus to the toggle when it is still in the dialog that closed', async () => {
      await mount(`${page()}${DIALOG}`, 'artui-nav');
      byId('log-out').addEventListener('click', openDialog);
      await openMenu();
      byId('log-out').focus();
      byId('log-out').click();
      await flush();
      // Browsers fire close before they move focus out of the closed dialog.
      byId('confirm').removeAttribute('open');

      byId('confirm').dispatchEvent(new Event('close'));

      expect(byId('toggle')).toHaveFocus();
    });

    it('leaves focus where the dialog put it back when that place can take it', async () => {
      await mount(`${page()}${DIALOG}`, 'artui-nav');
      byId('log-out').addEventListener('click', openDialog);
      await openMenu();
      byId('log-out').focus();
      byId('log-out').click();
      await flush();
      byId('confirm').removeAttribute('open');

      byId('outside').focus();
      byId('confirm').dispatchEvent(new Event('close'));

      expect(byId('outside')).toHaveFocus();
    });

    it('stays open on a click inside that is not a link or an action', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();

      byId('menu').click();
      await flush();

      expect(host).toHaveAttribute('data-open');
    });

    it('closes on Escape', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();

      pressKey('Escape', document.body);
      await flush();

      expect(host).not.toHaveAttribute('data-open');
    });

    it('returns focus to the toggle on Escape when focus was in the links', async () => {
      await mount(page(), 'artui-nav');
      await openMenu();
      byId('work-link').focus();

      pressKey('Escape');
      await flush();

      expect(byId('toggle')).toHaveFocus();
    });

    it('leaves focus outside the nav where it is on Escape', async () => {
      await mount(page(), 'artui-nav');
      await openMenu();
      byId('outside').focus();

      pressKey('Escape');
      await flush();

      expect(byId('outside')).toHaveFocus();
    });

    it('ignores an Escape a handler already used', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();
      document.body.addEventListener('keydown', (event) => event.preventDefault(), { capture: true, once: true });

      pressKey('Escape', document.body);
      await flush();

      expect(host).toHaveAttribute('data-open');
    });

    it('closes on a click outside', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();

      byId('outside').click();
      await flush();

      expect(host).not.toHaveAttribute('data-open');
    });

    it('closes when focus moves out of the nav', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();
      byId('work-link').focus();

      byId('outside').focus();
      await flush();

      expect(host).not.toHaveAttribute('data-open');
    });

    it('stays open while focus moves between its links', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();
      byId('about-link').focus();

      byId('work-link').focus();
      await flush();

      expect(host).toHaveAttribute('data-open');
    });

    it('closes when the links stop being folded', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();

      byId('toggle').style.display = 'none';
      reportResize(byId('toggle'));
      await flush();

      expect(host).not.toHaveAttribute('data-open');
    });

    it('fires artui-open-change with open false', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();
      const events = recordEvents<{ open: boolean }>(host, 'artui-open-change');

      pressKey('Escape', document.body);
      await flush();

      expect(events).toEqual([{ open: false }]);
    });

    it('makes the links inert again once closed', async () => {
      await mount(page(), 'artui-nav');
      await openMenu();

      pressKey('Escape', document.body);
      await flush();

      expect(byId('menu')).toHaveAttribute('inert');
    });

    it('stops listening once removed from the page', async () => {
      const host = await mount(page(), 'artui-nav');
      await openMenu();
      const events = recordEvents<{ open: boolean }>(host, 'artui-open-change');

      host.remove();
      pressKey('Escape', document.body);
      await flush();

      expect(events).toEqual([]);
    });
  });

  describe('current link', () => {
    it('marks no link without spy', async () => {
      await mount(page(), 'artui-nav');

      reportIntersections([[byId('work'), true]]);
      await flush();

      expect(byId('work-link')).not.toHaveAttribute('aria-current');
    });

    it('marks the link of the section in the reading area with aria-current="location"', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');

      reportIntersections([[byId('work'), true]]);
      await flush();

      expect(byId('work-link')).toHaveAttribute('aria-current', 'location');
    });

    it('observes a band across the top quarter of the viewport', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');

      const margins = FakeIntersectionObserver.instances.map((observer) => observer.options?.rootMargin);

      expect(margins).toContain('0px 0px -75% 0px');
    });

    it('measures the reading area in its own document, also inside a frame', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');

      const roots = FakeIntersectionObserver.instances.map((observer) => observer.options?.root);

      expect(roots).toEqual([document, document]);
    });

    it('picks the later section in the page when two are in the reading area', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');

      reportIntersections([
        [byId('work'), true],
        [byId('about'), true],
      ]);
      await flush();

      expect(byId('work-link')).toHaveAttribute('aria-current', 'location');
    });

    it('takes aria-current off the link that was current', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');
      reportIntersections([[byId('about'), true]]);

      reportIntersections([
        [byId('about'), false],
        [byId('work'), true],
      ]);
      await flush();

      expect(byId('about-link')).not.toHaveAttribute('aria-current');
    });

    it('keeps the current link while no section is in the reading area', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');
      reportIntersections([[byId('about'), true]]);

      reportIntersections([[byId('about'), false]]);
      await flush();

      expect(byId('about-link')).toHaveAttribute('aria-current', 'location');
    });

    it('marks no link once the reader is back above the first section', async () => {
      const host = await mount(page({ host: 'spy' }), 'artui-nav');
      const changes = recordEvents<{ link: HTMLAnchorElement | null }>(host, 'artui-current-change');
      reportIntersections([[byId('about'), true]]);
      for (const id of ['about', 'work']) {
        byId(id).getBoundingClientRect = () => ({ top: window.innerHeight }) as DOMRect;
      }

      reportIntersections([[byId('about'), false]]);
      await flush();

      expect(byId('about-link')).not.toHaveAttribute('aria-current');
      expect(changes.at(-1)).toEqual({ link: null });
    });

    it('leaves a link the app marked aria-current="page" alone', async () => {
      const list = LIST.replace('id="work-link"', 'id="work-link" aria-current="page"');
      await mount(page({ host: 'spy', list }), 'artui-nav');

      reportIntersections([[byId('about'), true]]);
      await flush();

      expect(byId('work-link')).toHaveAttribute('aria-current', 'page');
    });

    it('matches a link written with the page path before the hash', async () => {
      const list = LIST.replace('href="#work"', `href="${location.pathname}#work"`);
      await mount(page({ host: 'spy', list }), 'artui-nav');

      reportIntersections([[byId('work'), true]]);
      await flush();

      expect(byId('work-link')).toHaveAttribute('aria-current', 'location');
    });

    it('ignores a link to a section of another page', async () => {
      const list = LIST.replace('href="#work"', 'href="/elsewhere#work"');
      await mount(page({ host: 'spy', list }), 'artui-nav');

      reportIntersections([[byId('work'), true]]);
      await flush();

      expect(byId('work-link')).not.toHaveAttribute('aria-current');
    });

    it('fires artui-current-change with the new current link', async () => {
      const host = await mount(page({ host: 'spy' }), 'artui-nav');
      const events = recordEvents<{ link: HTMLAnchorElement | null }>(host, 'artui-current-change');

      reportIntersections([[byId('work'), true]]);
      await flush();

      expect(events).toEqual([{ link: byId('work-link') }]);
    });

    it('makes the last section in view current at the end of the page', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');
      reportIntersections([[byId('about'), true]]);
      reportInView([
        [byId('about'), true],
        [byId('work'), true],
      ]);

      scrollPageTo(1232);
      await settleScroll();

      expect(byId('work-link')).toHaveAttribute('aria-current', 'location');
    });

    it('lets the reading area decide before the end of the page', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');
      scrollPageTo(600);
      reportInView([
        [byId('about'), true],
        [byId('work'), true],
      ]);

      reportIntersections([[byId('about'), true]]);
      await settleScroll();

      expect(byId('about-link')).toHaveAttribute('aria-current', 'location');
    });

    it('lets the reading area decide on a page that does not scroll', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');
      reportInView([
        [byId('about'), true],
        [byId('work'), true],
      ]);

      reportIntersections([[byId('about'), true]]);
      await flush();

      expect(byId('about-link')).toHaveAttribute('aria-current', 'location');
    });

    it('makes a followed link current at once', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');
      reportIntersections([[byId('about'), true]]);

      byId('work-link').click();
      await flush();

      expect(byId('work-link')).toHaveAttribute('aria-current', 'location');
    });

    it('keeps a followed link current while the reading area holds another section', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');
      byId('work-link').click();

      reportIntersections([[byId('about'), true]]);
      scrollPageTo(600);
      await settleScroll();

      expect(byId('work-link')).toHaveAttribute('aria-current', 'location');
    });

    it('lets go of a followed link once the reader scrolls elsewhere', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');
      byId('work-link').click();
      reportIntersections([[byId('about'), true]]);

      document.dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }));
      scrollPageTo(500);
      await settleScroll();

      expect(byId('about-link')).toHaveAttribute('aria-current', 'location');
    });

    it('does not hold a link opened in a new tab', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');
      reportIntersections([[byId('about'), true]]);

      byId('work-link').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }));
      await flush();

      expect(byId('work-link')).not.toHaveAttribute('aria-current');
    });

    it('takes its aria-current off when spy is removed', async () => {
      const host = await mount(page({ host: 'spy' }), 'artui-nav');
      reportIntersections([[byId('work'), true]]);

      host.removeAttribute('spy');
      await flush();

      expect(byId('work-link')).not.toHaveAttribute('aria-current');
    });

    it('follows a section added to the page later', async () => {
      const list = LIST.replace('href="#work"', 'href="#later"');
      await mount(page({ host: 'spy', list }), 'artui-nav');
      const later = document.body.appendChild(Object.assign(document.createElement('section'), { id: 'later' }));
      reportResize(document.body);
      await flush();

      reportIntersections([[later, true]]);
      await flush();

      expect(byId('work-link')).toHaveAttribute('aria-current', 'location');
    });

    it('drops the current link when its section leaves the page', async () => {
      await mount(page({ host: 'spy' }), 'artui-nav');
      reportIntersections([[byId('work'), true]]);

      byId('work').remove();
      reportResize(document.body);
      await flush();

      expect(byId('work-link')).not.toHaveAttribute('aria-current');
    });

    it('stops following the sections once removed from the page', async () => {
      const host = await mount(page({ host: 'spy' }), 'artui-nav');
      const link = byId('work-link');

      host.remove();
      reportIntersections([[byId('work'), true]]);
      await flush();

      expect(link).not.toHaveAttribute('aria-current');
    });
  });

  describe('development checks', () => {
    it('accepts a correct nav', async () => {
      const host = await mount(page({ host: 'spy' }), 'artui-nav');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a nav without a toggle', async () => {
      const host = await mount(page({ toggle: '' }), 'artui-nav');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a nav named by aria-labelledby', async () => {
      const host = await mount(
        `<h2 id="nav-title">Sections</h2>${page({ nav: 'aria-labelledby="nav-title"' })}`,
        'artui-nav',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without a <nav>', async () => {
      const host = await mount('<artui-nav><a href="#about">About</a></artui-nav>', 'artui-nav');

      expect(host.getAttribute(ERROR)).toContain('<nav>');
    });

    it('reports a <nav> without a name', async () => {
      await mount(page({ nav: '' }), 'artui-nav');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 4.1.2]'));
    });

    it('reports a <nav> named after its role', async () => {
      const host = await mount(page({ nav: 'aria-label="Navigation"' }), 'artui-nav');

      expect(host.getAttribute(ERROR)).toContain('"Navigation"');
    });

    it('reports a <nav> without links', async () => {
      const host = await mount(page({ list: '<ul id="menu"><li>About</li></ul>' }), 'artui-nav');

      expect(host.getAttribute(ERROR)).toContain('no links');
    });

    it('reports a toggle after the links it shows', async () => {
      await mount(
        '<artui-nav><nav aria-label="Main"><ul id="menu"><li><a href="#about">About</a></li></ul>' +
          '<button type="button" commandfor="menu" command="--toggle">Menu</button></nav></artui-nav>',
        'artui-nav',
      );

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 2.4.3]'));
    });

    it('reports a toggle without a name', async () => {
      const host = await mount(page({ toggle: TOGGLE.replace('Menu', '') }), 'artui-nav');

      expect(host.getAttribute(ERROR)).toContain('no accessible name');
    });

    it('reports a toggle without type="button"', async () => {
      const host = await mount(page({ toggle: TOGGLE.replace('type="button" ', '') }), 'artui-nav');

      expect(host.getAttribute(ERROR)).toContain('type="button"');
    });

    it('reports a toggle whose commandfor points at nothing', async () => {
      const host = await mount(page({ toggle: TOGGLE.replace('commandfor="menu"', 'commandfor="missing"') }), 'artui-nav');

      expect(host.getAttribute(ERROR)).toContain('commandfor="missing"');
    });

    it('reports a toggle outside the <nav>', async () => {
      const host = await mount(
        `<artui-nav>${TOGGLE}<nav aria-label="Main">${LIST}</nav></artui-nav>`,
        'artui-nav',
      );

      expect(host.getAttribute(ERROR)).toContain('inside the <nav>');
    });

    it('reports a toggle nested deeper in the <nav>', async () => {
      const host = await mount(
        `<artui-nav><nav aria-label="Main"><div>${TOGGLE}</div>${LIST}</nav></artui-nav>`,
        'artui-nav',
      );

      expect(host.getAttribute(ERROR)).toContain('direct child of the <nav>');
    });

    it('accepts a --toggle button that opens a sub-list of the links', async () => {
      const list = `<ul id="menu">
        <li><a href="#about">About</a></li>
        <li><button type="button" command="--toggle" commandfor="sub">More</button><ul id="sub"><li><a href="#work">Work</a></li></ul></li>
      </ul>`;
      const host = await mount(page({ toggle: '', list }), 'artui-nav');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports spy without a link to a section of the page', async () => {
      const list = '<ul id="menu"><li><a href="/about">About</a></li></ul>';
      const host = await mount(page({ host: 'spy', list }), 'artui-nav');

      expect(host.getAttribute(ERROR)).toContain('spy');
    });

    it('warns about two navs with the same name', async () => {
      await mount(`${page()}<nav aria-label="main"><a href="/">Home</a></nav>`, 'artui-nav');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('"Main"'));
    });

    it('does not warn about navs with different names', async () => {
      await mount(`${page()}<nav aria-label="Footer"><a href="/">Home</a></nav>`, 'artui-nav');

      expect(warnSpy).not.toHaveBeenCalled();
    });
  });
});
