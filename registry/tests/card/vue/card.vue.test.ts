import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h } from 'vue';

import Card from '../../../components/card/vue/card.vue';
import CardLink from '../../../components/card/vue/card-link.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

const DESCRIPTION = 'A notes app that keeps your data in your own pod.';

function projectCard(cardProps: Record<string, unknown> = {}, linkProps: Record<string, unknown> = {}) {
  return () =>
    h(Card, cardProps, () => [
      h('h3', null, h(CardLink, { href: '#solid-notes', ...linkProps }, () => 'Solid notes')),
      h('p', null, DESCRIPTION),
      h('p', null, ['Made with ', h('a', { href: '#art' }, 'Art')]),
    ]);
}

// Vitest leaves CSS imports out of jsdom; without card.css the element would
// report the card as unpositioned.
const CARD_CSS = readFileSync(resolve(import.meta.dirname, '../../../components/card/card.css'), 'utf8');

describe('Card (Vue)', () => {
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

  it('renders the content inside <artui-card>', async () => {
    await mountVue(projectCard());

    expect(screen.getByText(DESCRIPTION).parentElement?.localName).toBe('artui-card');
  });

  it('marks CardLink as the link the card follows', async () => {
    await mountVue(projectCard());

    expect(screen.getByRole('link', { name: 'Solid notes' })).toHaveAttribute('data-card-link');
  });

  it('puts class on the card element', async () => {
    await mountVue(projectCard({ class: 'project' }));

    expect(document.querySelector('artui-card')).toHaveClass('project');
  });

  it('drops a role passed to the card', async () => {
    await mountVue(projectCard({ role: 'link' }));

    expect(document.querySelector('artui-card')).not.toHaveAttribute('role');
  });

  it('passes link attributes to the <a>', async () => {
    await mountVue(projectCard({}, { target: '_blank', rel: 'me' }));

    expect(screen.getByRole('link', { name: 'Solid notes' })).toHaveAttribute('rel', 'me');
  });

  it('drops a tabindex passed to the link', async () => {
    await mountVue(projectCard({}, { tabindex: '-1' }));

    expect(screen.getByRole('link', { name: 'Solid notes' })).not.toHaveAttribute('tabindex');
  });

  it('keeps a click on another link inside the card', async () => {
    await mountVue(projectCard());

    await userEvent.click(screen.getByRole('link', { name: 'Art' }));
    await flush();

    expect(window.location.hash).toBe('#art');
  });

  it('leaves the card out of the Tab order', async () => {
    await mountVue(projectCard());

    await userEvent.tab();

    expect(screen.getByRole('link', { name: 'Solid notes' })).toHaveFocus();
  });

  it('throws when CardLink is rendered outside a Card', () => {
    const app = createApp(() => h(CardLink, { href: '#solid-notes' }, () => 'Solid notes'));
    app.config.warnHandler = () => {};

    expect(() => app.mount(document.createElement('div'))).toThrow('[artui] <CardLink> must be rendered inside <Card>.');
  });

  it('warns about a vague slot text at runtime', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await mountVue(() =>
      h(Card, null, () => [h('h3', null, 'Solid notes'), h(CardLink, { href: '#solid-notes' }, () => 'Read more')]),
    );

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 2.4.4]: The card link is named "Read more"'));
  });

  it('hydrates the server HTML without a warning', async () => {
    const { warnings } = await hydrateVue(projectCard({ class: 'project' }, { target: '_blank' }));

    expect(warnings).toEqual([]);
  });
});
