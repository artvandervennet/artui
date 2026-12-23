import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/breadcrumb/breadcrumb-element';
import { flush, mount } from '../helpers';

const ERROR = 'data-artui-error';
const HOME = '<li><a id="home" href="/">Home</a></li>';
const GUIDES = '<li><a id="guides" href="/guides">Guides</a></li>';
const PAINT = '<li><a id="paint" href="/guides/paint">Paint</a></li>';

interface TrailParts {
  nav?: string;
  items?: string;
  list?: 'ol' | 'ul';
}

function trail({ nav = 'aria-label="Breadcrumb"', items = HOME + GUIDES + PAINT, list = 'ol' }: TrailParts = {}): string {
  return `<artui-breadcrumb><nav ${nav}><${list}>${items}</${list}></nav></artui-breadcrumb>`;
}

function byId(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement;
}

describe('<artui-breadcrumb>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('the current page', () => {
    it('marks the last link as the current page when none is marked', async () => {
      await mount(trail(), 'artui-breadcrumb');

      expect(byId('paint')).toHaveAttribute('aria-current', 'page');
    });

    it('leaves the other links unmarked', async () => {
      await mount(trail(), 'artui-breadcrumb');

      expect(byId('guides')).not.toHaveAttribute('aria-current');
    });

    it('keeps the mark the author wrote', async () => {
      await mount(trail({ items: HOME + GUIDES + PAINT.replace('<a', '<a aria-current="page"') }), 'artui-breadcrumb');

      expect(byId('paint')).toHaveAttribute('aria-current', 'page');
    });

    it('moves its mark to a link added at the end', async () => {
      const host = await mount(trail(), 'artui-breadcrumb');

      host.querySelector('ol')?.insertAdjacentHTML('beforeend', '<li><a id="red" href="/guides/paint/red">Red</a></li>');
      await flush();

      expect(byId('paint')).not.toHaveAttribute('aria-current');
    });

    it('marks the new last link', async () => {
      const host = await mount(trail(), 'artui-breadcrumb');

      host.querySelector('ol')?.insertAdjacentHTML('beforeend', '<li><a id="red" href="/guides/paint/red">Red</a></li>');
      await flush();

      expect(byId('red')).toHaveAttribute('aria-current', 'page');
    });

    it('drops its mark once the author marks a link', async () => {
      const host = await mount(trail({ items: HOME + GUIDES }), 'artui-breadcrumb');

      host.querySelector('ol')?.insertAdjacentHTML('beforeend', PAINT.replace('<a', '<a aria-current="page"'));
      await flush();

      expect(byId('guides')).not.toHaveAttribute('aria-current');
    });
  });

  describe('development checks', () => {
    it('accepts a correct trail', async () => {
      const host = await mount(trail(), 'artui-breadcrumb');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a trail named by aria-labelledby', async () => {
      const host = await mount(
        `<h2 id="trail-title">You are here</h2>${trail({ nav: 'aria-labelledby="trail-title"' })}`,
        'artui-breadcrumb',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts the comments a framework leaves inside an item', async () => {
      const host = await mount(trail({ items: `<li><!--[--><a href="/">Home</a><!--]--></li>${GUIDES}` }), 'artui-breadcrumb');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without a <nav>', async () => {
      const host = await mount('<artui-breadcrumb><ol>' + HOME + GUIDES + '</ol></artui-breadcrumb>', 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('<nav>');
    });

    it('reports a <nav> without a name', async () => {
      await mount(trail({ nav: '' }), 'artui-breadcrumb');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 4.1.2]'));
    });

    it('reports a <nav> named after its role', async () => {
      const host = await mount(trail({ nav: 'aria-label="Navigation"' }), 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('"Navigation"');
    });

    it('reports a <ul>', async () => {
      const host = await mount(trail({ list: 'ul' }), 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('<ol>');
    });

    it('reports items in a <div>', async () => {
      const host = await mount(
        '<artui-breadcrumb><nav aria-label="Breadcrumb"><div><a href="/">Home</a><a href="/guides">Guides</a></div></nav></artui-breadcrumb>',
        'artui-breadcrumb',
      );

      expect(host.getAttribute(ERROR)).toContain('<ol>');
    });

    it('reports a trail of one item', async () => {
      const host = await mount(trail({ items: HOME }), 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('at least two');
    });

    it('reports a <button> item', async () => {
      await mount(trail({ items: HOME + '<li><button type="button">Guides</button></li>' }), 'artui-breadcrumb');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('<button>'));
    });

    it('reports an item that is plain text', async () => {
      const host = await mount(trail({ items: HOME + '<li>Guides</li>' }), 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('<a href>');
    });

    it('reports a link without text', async () => {
      const host = await mount(trail({ items: HOME + '<li><a href="/guides"></a></li>' }), 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('no accessible name');
    });

    it('reports a separator written as text inside an item', async () => {
      await mount(trail({ items: '<li><a href="/">Home</a> / </li>' + GUIDES }), 'artui-breadcrumb');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 1.3.1]'));
    });

    it('names the separator it found', async () => {
      const host = await mount(trail({ items: '<li><a href="/">Home</a><span aria-hidden="true">›</span></li>' + GUIDES }), 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('"›"');
    });

    it('reports a separator written as an item of its own', async () => {
      const host = await mount(trail({ items: HOME + '<li aria-hidden="true">/</li>' + GUIDES }), 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('separator');
    });

    it('reports a separator element between the items', async () => {
      const host = await mount(trail({ items: HOME + '<span>/</span>' + GUIDES }), 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('separator');
    });

    it('reports aria-current on an item that is not the last', async () => {
      const host = await mount(trail({ items: HOME + GUIDES.replace('<a', '<a aria-current="page"') + PAINT }), 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('last');
    });

    it('reports two items marked as the current page', async () => {
      const host = await mount(
        trail({ items: HOME.replace('<a', '<a aria-current="page"') + GUIDES.replace('<a', '<a aria-current="page"') }),
        'artui-breadcrumb',
      );

      expect(host.getAttribute(ERROR)).toContain('one current page');
    });

    it('reports an aria-current other than "page"', async () => {
      const host = await mount(trail({ items: HOME + GUIDES.replace('<a', '<a aria-current="location"') }), 'artui-breadcrumb');

      expect(host.getAttribute(ERROR)).toContain('aria-current="page"');
    });
  });
});
