import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/card/card-element';
import { flush, mount } from '../helpers';

const ERROR = 'data-artui-error';
// Hash links: jsdom follows them without trying to load a page.
const HEADING = '<h3><a id="primary" href="#solid-notes">Solid notes</a></h3>';
const TEXT = '<p id="text">A notes app that keeps your data in your own pod.</p>';
const VAGUE_MESSAGE =
  'The card link is named "Read more", which does not say where it goes when read alone, as in a screen reader\'s list of links. Text around it may satisfy 2.4.4, but the stricter 2.4.9 fails. Put the link in the card\'s heading, or add what the card is about to its name, such as "Read more about Solid notes".';

// Vitest leaves CSS imports out of jsdom: the layout checks read the
// component's real stylesheet, so the tests put it on the page.
const CARD_CSS = readFileSync(resolve(import.meta.dirname, '../../components/card/card.css'), 'utf8');

function card(content = `${HEADING}${TEXT}`, attributes = ''): string {
  return `<artui-card ${attributes}>${content}</artui-card>`;
}

function getById<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

describe('<artui-card>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const style = document.createElement('style');
    style.textContent = CARD_CSS;
    document.head.append(style);
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  describe('pointer, keyboard and screen readers', () => {
    // The link's own overlay takes the clicks, so the element adds none.
    it('sends no click of its own to the link', async () => {
      await mount(card(), 'artui-card');
      const clicks: Event[] = [];
      getById('primary').addEventListener('click', (event) => clicks.push(event));

      getById('text').click();

      expect(clicks).toEqual([]);
    });

    it('leaves the card out of the Tab order', async () => {
      const host = await mount(card(), 'artui-card');

      expect(host).not.toHaveAttribute('tabindex');
    });

    it('gives the card no role', async () => {
      const host = await mount(card(), 'artui-card');

      expect(host).not.toHaveAttribute('role');
    });
  });

  describe('misuse in development', () => {
    it('accepts a card with a link in its heading', async () => {
      const host = await mount(card(), 'artui-card');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a link that holds only an image with alt text', async () => {
      const host = await mount(card('<h3><a href="#solid-notes"><img src="logo.svg" alt="Solid notes"></a></h3>'), 'artui-card');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a "read more" link named after the card', async () => {
      const host = await mount(
        card(`<h3>Solid notes</h3>${TEXT}<a href="#solid-notes" data-card-link>Read more<span class="visually-hidden"> about Solid notes</span></a>`),
        'artui-card',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts an aria-label that starts with the visible text', async () => {
      const host = await mount(
        card('<h3>Solid notes</h3><a href="#solid-notes" data-card-link aria-label="Read more about Solid notes">Read more</a>'),
        'artui-card',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts more heading links when one is marked data-card-link', async () => {
      const host = await mount(card('<h3><a href="#a">Solid notes</a> by <a href="#b" data-card-link>Art</a></h3>'), 'artui-card');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a heading link titled with a word that can be a real title', async () => {
      const host = await mount(card('<h3><a href="#details">Details</a></h3>'), 'artui-card');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a control in a shadow root that carries data-card-lift', async () => {
      const host = await mount(card(`${HEADING}<span id="widget" data-card-lift></span>`), 'artui-card');
      getById('widget').attachShadow({ mode: 'open' }).append(document.createElement('button'));
      host.append(document.createElement('p'));
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a card without a link', async () => {
      const host = await mount(card(`<h3>Solid notes</h3>${TEXT}`), 'artui-card');

      expect(host).toHaveAttribute(
        ERROR,
        'The card has no link to follow. Put a link in its heading or mark one with data-card-link; for a card that leads nowhere, use a plain <article>.',
      );
    });

    it('reports two heading links when neither is marked', async () => {
      const host = await mount(card('<h3><a href="#a">Solid notes</a> by <a href="#b">Art</a></h3>'), 'artui-card');

      expect(host).toHaveAttribute(
        ERROR,
        'The card has 2 links in its headings and none marked data-card-link. Mark the one the whole card follows with data-card-link.',
      );
    });

    it('reports two links marked data-card-link', async () => {
      const host = await mount(
        card('<h3><a href="#a" data-card-link>Solid notes</a></h3><a href="#b" data-card-link>Case study</a>'),
        'artui-card',
      );

      expect(host).toHaveAttribute(ERROR, '2 links carry data-card-link. Keep it on the one link the whole card follows.');
    });

    it('reports data-card-link on something that is not a link', async () => {
      const host = await mount(card(`${HEADING}<button type="button" data-card-link>Open</button>`), 'artui-card');

      expect(host).toHaveAttribute(ERROR, 'data-card-link is on a <button>. Put it on the <a href> the whole card follows.');
    });

    it('reports a link without a name', async () => {
      const host = await mount(card('<h3><a href="#solid-notes"> </a></h3>'), 'artui-card');

      expect(host).toHaveAttribute(ERROR, 'The card link has no accessible name. Add text, aria-label or aria-labelledby.');
    });

    it('reports a link named after a placeholder', async () => {
      const host = await mount(card('<h3><a href="#solid-notes">Image</a></h3>'), 'artui-card');

      expect(host).toHaveAttribute(
        ERROR,
        'The card link is named "Image" by its text, which says nothing. Write a name that says what it is for.',
      );
    });

    it('logs the name criterion for a missing name', async () => {
      await mount(card('<h3><a href="#solid-notes"></a></h3>'), 'artui-card');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-card> [WCAG 4.1.2]: The card link has no accessible name. Add text, aria-label or aria-labelledby.',
      );
    });

    it('reports a card inside another card', async () => {
      await mount(card(`${HEADING}${card('<h4><a href="#inner">Inner project</a></h4>', 'id="inner"')}`), 'artui-card');

      expect(getById('inner')).toHaveAttribute(
        ERROR,
        'This card is inside another <artui-card>. Put cards side by side: the outer card\'s link would cover the inner card.',
      );
    });

    it('reports a card that holds another card', async () => {
      const host = await mount(card(`${HEADING}${card('<h4><a href="#inner">Inner project</a></h4>')}`), 'artui-card');

      expect(host).toHaveAttribute(
        ERROR,
        'This card holds another <artui-card>. Put cards side by side: the outer card\'s link would cover the inner card.',
      );
    });

    it('reports a card inside a button', async () => {
      const host = await mount(`<button type="button">${card()}</button>`, 'artui-card');

      expect(host).toHaveAttribute(
        ERROR,
        'The card is inside a <button>. Its links cannot work inside another control: move the card out, and let its own link lead the way.',
      );
    });

    it('reports a card inside a link', async () => {
      const outer = document.createElement('a');
      outer.href = '#outer';
      document.body.append(outer);
      outer.append(Object.assign(document.createElement('artui-card'), { innerHTML: `${HEADING}${TEXT}` }));
      await flush();

      expect(outer.querySelector('artui-card')).toHaveAttribute(
        ERROR,
        'The card is inside a <a>. Its links cannot work inside another control: move the card out, and let its own link lead the way.',
      );
    });

    it('logs the criterion for a card inside a control', async () => {
      await mount(`<button type="button">${card()}</button>`, 'artui-card');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-card> [WCAG 4.1.2]: The card is inside a <button>. Its links cannot work inside another control: move the card out, and let its own link lead the way.',
      );
    });

    it('clears the report once a link is added', async () => {
      const host = await mount(card('<h3>Solid notes</h3>'), 'artui-card');

      host.querySelector('h3')?.replaceChildren(Object.assign(document.createElement('a'), { href: '#solid-notes', textContent: 'Solid notes' }));
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('the overlay in development', () => {
    it('reports no layout problem when card.css is not loaded, as in a jsdom test', async () => {
      document.head.innerHTML = '';

      const host = await mount(card(), 'artui-card');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('still warns about a vague name when card.css is not loaded', async () => {
      document.head.innerHTML = '';

      await mount(card('<h3>Solid notes</h3><a href="#solid-notes" data-card-link>Read more</a>'), 'artui-card');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 2.4.4]'));
    });

    it.each(['contents', 'none'])('reports a link with display: %s', async (display) => {
      const host = await mount(card(`<h3><a href="#solid-notes" style="display: ${display}">Solid notes</a></h3>`), 'artui-card');

      expect(host).toHaveAttribute(
        ERROR,
        `The card link has display: ${display}, so it has no box to stretch over the card. Let it display inline or block.`,
      );
    });

    it('reports a positioned link', async () => {
      const host = await mount(card('<h3><a href="#solid-notes" style="position: relative">Solid notes</a></h3>'), 'artui-card');

      expect(host).toHaveAttribute(
        ERROR,
        'The card link has position: relative, so its overlay covers only the link. Leave the link unpositioned.',
      );
    });

    it.each([
      ['position', 'relative'],
      ['transform', 'rotate(1deg)'],
      ['filter', 'blur(1px)'],
      ['contain', 'paint'],
      ['container-type', 'inline-size'],
    ])('reports an element between the card and its link with %s: %s', async (property, value) => {
      const host = await mount(card(`<h3 style="${property}: ${value}"><a href="#solid-notes">Solid notes</a></h3>`), 'artui-card');

      expect(host).toHaveAttribute(
        ERROR,
        `The card link's overlay stops at the <h3> around it, which has ${property}: ${value}. Remove that, so the overlay covers the whole card.`,
      );
    });

    it('reports a card that is not positioned', async () => {
      const host = await mount(card(HEADING, 'style="position: static"'), 'artui-card');

      expect(host).toHaveAttribute(
        ERROR,
        'The card has position: static, so its link\'s overlay covers the nearest positioned box around the card instead. Keep artui-card positioned.',
      );
    });

    it('accepts a card with a transform', async () => {
      const host = await mount(card(HEADING, 'style="transform: rotate(1deg)"'), 'artui-card');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a card with overflow: hidden', async () => {
      const host = await mount(card(HEADING, 'style="overflow: hidden"'), 'artui-card');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a control in a shadow root that the overlay covers', async () => {
      const host = await mount(card(`${HEADING}<span id="widget"></span>`), 'artui-card');
      getById('widget').attachShadow({ mode: 'open' }).append(document.createElement('button'));
      host.append(document.createElement('p'));
      await flush();

      expect(host).toHaveAttribute(
        ERROR,
        'The <span> in the card has controls in its shadow root, and the card link\'s overlay covers them. Add data-card-lift to it.',
      );
    });
  });

  describe('custom elements defined after the card', () => {
    it('reports a shadow-root control of an element defined later', async () => {
      const host = await mount(card(`${HEADING}<late-rating></late-rating>`), 'artui-card');
      customElements.define(
        'late-rating',
        class extends HTMLElement {
          connectedCallback(): void {
            this.attachShadow({ mode: 'open' }).append(document.createElement('button'));
          }
        },
      );
      await flush();

      expect(host).toHaveAttribute(
        ERROR,
        'The <late-rating> in the card has controls in its shadow root, and the card link\'s overlay covers them. Add data-card-lift to it.',
      );
    });
  });

  describe('vague link names in development', () => {
    it.each(['Read more', 'Click here', 'Learn more →', 'MORE'])('warns about a link named "%s"', async (name) => {
      await mount(card(`<h3>Solid notes</h3><a href="#solid-notes" data-card-link>${name}</a>`), 'artui-card');

      expect(warnSpy).toHaveBeenCalledWith(
        `[artui] <artui-card> [WCAG 2.4.4]: The card link is named "${name}", which does not say where it goes when read alone, as in a screen reader's list of links. Text around it may satisfy 2.4.4, but the stricter 2.4.9 fails. Put the link in the card's heading, or add what the card is about to its name, such as "${name} about Solid notes".`,
      );
    });

    it('does not mark the card for a vague name', async () => {
      const host = await mount(card('<h3>Solid notes</h3><a href="#solid-notes" data-card-link>Read more</a>'), 'artui-card');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('warns once while the name stays the same', async () => {
      const host = await mount(card('<h3>Solid notes</h3><a href="#solid-notes" data-card-link>Read more</a>'), 'artui-card');

      host.append(document.createElement('p'));
      await flush();

      expect(warnSpy.mock.calls).toEqual([[`[artui] <artui-card> [WCAG 2.4.4]: ${VAGUE_MESSAGE}`]]);
    });

    it('does not warn about a specific name', async () => {
      await mount(card(), 'artui-card');

      expect(warnSpy).not.toHaveBeenCalled();
    });
  });

  describe('registration', () => {
    it('can be loaded a second time without throwing', async () => {
      vi.resetModules();

      await expect(import('../../components/card/card-element')).resolves.toBeDefined();
    });
  });
});
