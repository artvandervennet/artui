// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Accordion from '../../../components/accordion/vue/accordion.vue';
import AccordionHeader from '../../../components/accordion/vue/accordion-header.vue';
import AccordionItem from '../../../components/accordion/vue/accordion-item.vue';
import AccordionPanel from '../../../components/accordion/vue/accordion-panel.vue';
import AccordionTrigger from '../../../components/accordion/vue/accordion-trigger.vue';

function item(value: string, title: string, content: string, options: { disabled?: boolean; class?: string } = {}) {
  return h(AccordionItem, { value, ...options }, () => [
    h(AccordionHeader, null, () => h(AccordionTrigger, null, () => title)),
    h(AccordionPanel, null, () => content),
  ]);
}

// One open item, one closed item and one closed disabled item.
function renderPage(): Promise<string> {
  return renderToString(
    createSSRApp(() =>
      h(Accordion, { headingLevel: 3, defaultValue: 'shipping', class: 'faq' }, () => [
        item('shipping', 'Shipping', 'Orders ship within two days.', { class: 'faq-item' }),
        item('returns', 'Returns', 'Return within 30 days.'),
        item('gift-wrap', 'Gift wrap', 'Not available this season.', { disabled: true }),
      ]),
    ),
  );
}

describe('Accordion (Vue) on the server', () => {
  it('renders every heading, button and panel into the server HTML', async () => {
    const html = await renderPage();

    expect(html).toBe(
      '<artui-accordion type="single" class="faq"><!--[--><!--[-->' +
        '<h3 class="faq-item"><!--[--><button type="button" commandfor="v-0-panel" command="--toggle" aria-expanded="true"><!--[-->Shipping<!--]--></button><!--]--></h3>' +
        '<div id="v-0-panel" data-value="shipping" tabindex="-1" class="faq-item"><!--[-->Orders ship within two days.<!--]--></div><!--]--><!--[-->' +
        '<h3><!--[--><button type="button" commandfor="v-1-panel" command="--toggle" aria-expanded="false"><!--[-->Returns<!--]--></button><!--]--></h3>' +
        '<div id="v-1-panel" data-value="returns" tabindex="-1" hidden="until-found"><!--[-->Return within 30 days.<!--]--></div><!--]--><!--[-->' +
        '<h3><!--[--><button type="button" commandfor="v-2-panel" command="--toggle" aria-expanded="false" aria-disabled="true"><!--[-->Gift wrap<!--]--></button><!--]--></h3>' +
        '<div id="v-2-panel" data-value="gift-wrap" tabindex="-1" hidden><!--[-->Not available this season.<!--]--></div><!--]--><!--]--></artui-accordion>',
    );
  });

  // `hidden` is bound to false for an open panel: the server renderer must
  // leave the attribute out, not write a bare `hidden`.
  it('renders an open panel without hidden', async () => {
    const html = await renderPage();

    expect(html).toContain('<div id="v-0-panel" data-value="shipping" tabindex="-1" class="faq-item">');
  });

  it('renders a closed panel with hidden="until-found"', async () => {
    const html = await renderPage();

    expect(html).toContain('<div id="v-1-panel" data-value="returns" tabindex="-1" hidden="until-found">');
  });

  it('renders a closed disabled panel with plain hidden', async () => {
    const html = await renderPage();

    expect(html).toContain('<div id="v-2-panel" data-value="gift-wrap" tabindex="-1" hidden>');
  });

  it('renders the controlled value on the host', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Accordion, { headingLevel: 3, type: 'multiple', modelValue: ['shipping', 'returns'] }, () => [
          item('shipping', 'Shipping', 'Orders ship within two days.'),
          item('returns', 'Returns', 'Return within 30 days.'),
        ]),
      ),
    );

    expect(html.startsWith('<artui-accordion type="multiple" value="shipping returns">')).toBe(true);
  });
});
