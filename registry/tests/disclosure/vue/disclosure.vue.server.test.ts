// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. This also proves the element module imports cleanly without
// a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Disclosure from '../../../components/disclosure/vue/disclosure.vue';

function render(props: Record<string, unknown>, slots: Record<string, () => unknown> = {}): Promise<string> {
  return renderToString(createSSRApp(() => h(Disclosure, props, { default: () => 'Colour and size', ...slots })));
}

describe('Disclosure (Vue) on the server', () => {
  it('renders a closed <details> with its summary', async () => {
    const html = await render({ summary: 'Show filters', class: 'filters' });

    expect(html).toBe(
      '<artui-disclosure class="filters"><details><summary>Show filters</summary><!--[-->Colour and size<!--]--></details></artui-disclosure>',
    );
  });

  it('renders an open <details> for defaultOpen', async () => {
    const html = await render({ summary: 'Show filters', defaultOpen: true, name: 'faq' });

    expect(html).toBe(
      '<artui-disclosure><details open name="faq"><summary>Show filters</summary><!--[-->Colour and size<!--]--></details></artui-disclosure>',
    );
  });

  it('renders open on the host for a bound open value', async () => {
    const html = await render({ summary: 'Show filters', open: true });

    expect(html).toMatch(/^<artui-disclosure open>/);
  });

  it('renders the wording of both states in their own parts', async () => {
    const html = await render({ summary: 'Show more', openSummary: 'Show less' });

    expect(html).toContain(
      '<summary><!--[--><span data-artui-when="closed">Show more</span><span data-artui-when="open">Show less</span><!--]--></summary>',
    );
  });

  it('renders the heading shape with a hidden="until-found" panel', async () => {
    const html = await render({ summary: 'Filters', headingLevel: 3 });

    expect(html).toBe(
      '<artui-disclosure><!--[--><h3><button type="button" commandfor="v-0-panel" command="--toggle" aria-expanded="false">Filters</button></h3>' +
        '<div id="v-0-panel" hidden="until-found"><!--[-->Colour and size<!--]--></div><!--]--></artui-disclosure>',
    );
  });

  it('renders the summary slot', async () => {
    const html = await render({}, { summary: () => h('strong', 'Ana') });

    expect(html).toContain('<summary><!--[--><strong>Ana</strong><!--]--></summary>');
  });
});
