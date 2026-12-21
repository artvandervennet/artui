// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. This also proves the element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Tree from '../../../components/tree/vue/tree.vue';
import TreeItem from '../../../components/tree/vue/tree-item.vue';

function renderPage(props: Record<string, unknown> = {}): Promise<string> {
  return renderToString(
    createSSRApp(() =>
      h(Tree, { 'aria-label': 'Files', ...props } as never, () => [
        h(TreeItem, { value: 'src', label: 'src' }, () => [h(TreeItem, { value: 'index' }, () => 'index.ts')]),
        h(TreeItem, { value: 'readme' }, () => 'README.md'),
      ]),
    ),
  );
}

describe('Tree (Vue) on the server', () => {
  it('renders the tree with its name on the list', async () => {
    const html = await renderPage();

    expect(html).toContain('<ul role="tree" aria-label="Files">');
  });

  it('renders a closed parent with its group hidden', async () => {
    const html = await renderPage();

    expect(html).toMatch(/role="group" hidden/);
  });

  it('renders an open parent with its group shown', async () => {
    const html = await renderPage({ defaultExpanded: ['src'] });

    expect(html).not.toMatch(/role="group" hidden/);
  });

  it('renders the selected item', async () => {
    const html = await renderPage({ selectionMode: 'single', defaultValue: 'readme' });

    expect(html).toMatch(/data-value="readme"[^>]*aria-selected="true"/);
  });

  it('renders selection-mode on the host', async () => {
    const html = await renderPage({ selectionMode: 'multiple', defaultValue: [] });

    expect(html).toContain('selection-mode="multiple"');
  });
});
