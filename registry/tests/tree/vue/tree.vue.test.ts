import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import Tree from '../../../components/tree/vue/tree.vue';
import TreeItem from '../../../components/tree/vue/tree-item.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

function getItem(value: string): HTMLElement {
  return document.querySelector(`li[data-value="${value}"]`) as HTMLElement;
}

function getRow(item: HTMLElement): HTMLElement {
  return item.querySelector(':scope > [data-artui-tree-row]') as HTMLElement;
}

async function press(element: HTMLElement, keys: string): Promise<void> {
  const user = userEvent.setup();
  element.focus();
  await user.keyboard(keys);
  await flush();
}

async function userClick(element: HTMLElement): Promise<void> {
  element.click();
  await flush();
}

function files(treeProps: Record<string, unknown> = {}, isSrcOpen = false) {
  return () =>
    h(Tree, { 'aria-label': 'Files', ...treeProps } as never, () => [
      h(TreeItem, { value: 'src', label: 'src', defaultExpanded: isSrcOpen }, () => [
        h(TreeItem, { value: 'index' }, () => 'index.ts'),
      ]),
      h(TreeItem, { value: 'readme' }, () => 'README.md'),
    ]);
}

describe('Tree (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders the name on the list with role="tree"', async () => {
      await mountVue(files());

      expect(document.querySelector('artui-tree > ul[role="tree"]')).toHaveAttribute('aria-label', 'Files');
    });

    it('renders a parent closed', async () => {
      await mountVue(files());

      expect(getItem('src')).toHaveAttribute('aria-expanded', 'false');
    });

    it('renders a parent with defaultExpanded open', async () => {
      await mountVue(files({}, true));

      expect(getItem('src')).toHaveAttribute('aria-expanded', 'true');
    });

    it('renders the slot text of a leaf in its row', async () => {
      await mountVue(files());

      expect(getRow(getItem('readme'))).toHaveTextContent('README.md');
    });

    it('gives a leaf no toggle', async () => {
      await mountVue(files());

      expect(getRow(getItem('readme')).querySelector('[data-artui-tree-toggle]')).toBeNull();
    });

    it('renders a link item with the link as the treeitem', async () => {
      await mountVue(() =>
        h(Tree, { 'aria-label': 'Pages' }, () => [h(TreeItem, { value: 'home', href: '/home' }, () => 'Home')]),
      );

      expect(document.querySelector('a[href="/home"]')).toHaveAttribute('role', 'treeitem');
    });

    it('renders aria-selected in single mode', async () => {
      await mountVue(files({ selectionMode: 'single', defaultValue: 'readme' }));

      expect(getItem('readme')).toHaveAttribute('aria-selected', 'true');
    });

    it('renders no aria-selected without a selection mode', async () => {
      await mountVue(files());

      expect(document.querySelector('[aria-selected]')).toBeNull();
    });

    it('passes a correct tree without reporting misuse', async () => {
      await mountVue(files());

      expect(document.querySelector('artui-tree')).not.toHaveAttribute('data-artui-error');
    });

    it('needs no isCustomElement setting', async () => {
      const { warnings } = await mountVue(files());

      expect(warnings).toEqual([]);
    });
  });

  describe('hydration', () => {
    it('hydrates the server HTML without warnings', async () => {
      const { warnings } = await hydrateVue(files({ selectionMode: 'single', defaultValue: 'index', defaultExpanded: ['src'] }));

      expect(warnings).toEqual([]);
    });
  });

  describe('click', () => {
    it('emits click on Enter', async () => {
      const onClick = vi.fn();
      await mountVue(() => h(Tree, { 'aria-label': 'Actions' }, () => [h(TreeItem, { value: 'new', onClick }, () => 'New file')]));

      await press(getItem('new'), '{Enter}');

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('does not emit a parent click for a click in its child', async () => {
      const onClick = vi.fn();
      await mountVue(() =>
        h(Tree, { 'aria-label': 'Files', defaultExpanded: ['src'] }, () => [
          h(TreeItem, { value: 'src', label: 'src', onClick }, () => [h(TreeItem, { value: 'index' }, () => 'index.ts')]),
        ]),
      );

      await userClick(getRow(getItem('index')));

      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('v-model', () => {
    it('emits the selected value in single mode', async () => {
      const onUpdate = vi.fn();
      await mountVue(files({ selectionMode: 'single', 'onUpdate:modelValue': onUpdate }));

      await userClick(getRow(getItem('readme')));

      expect(onUpdate).toHaveBeenCalledWith('readme');
    });

    it('emits the list in multiple mode', async () => {
      const onUpdate = vi.fn();
      await mountVue(files({ selectionMode: 'multiple', defaultValue: ['src'], 'onUpdate:modelValue': onUpdate }));

      await userClick(getRow(getItem('readme')));

      expect(onUpdate).toHaveBeenCalledWith(['src', 'readme']);
    });

    it('emits the open parents for v-model:expanded', async () => {
      const onUpdate = vi.fn();
      await mountVue(files({ 'onUpdate:expanded': onUpdate }));

      await press(getItem('src'), '{ArrowRight}');

      expect(onUpdate).toHaveBeenCalledWith(['src']);
    });

    it('selects the item a changed model names', async () => {
      const selected = ref('readme');
      await mountVue(
        defineComponent(() => () =>
          h(
            Tree,
            {
              'aria-label': 'Files',
              selectionMode: 'single',
              modelValue: selected.value,
              'onUpdate:modelValue': (value: string) => {
                selected.value = value;
              },
            } as never,
            () => [
              h(TreeItem, { value: 'src', label: 'src' }, () => [h(TreeItem, { value: 'index' }, () => 'index.ts')]),
              h(TreeItem, { value: 'readme' }, () => 'README.md'),
            ],
          ),
        ),
      );

      selected.value = 'src';
      await flush();

      expect(getItem('src')).toHaveAttribute('aria-selected', 'true');
    });
  });
});
