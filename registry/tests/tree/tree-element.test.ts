import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { flush, mount } from '../helpers';

import '../../components/tree/tree-element';

import type { TreeExpandedChangeDetail, TreeSelectionChangeDetail } from '../../components/tree/tree-element';

const ERROR = 'data-artui-error';
const TAG = 'artui-tree';

// src (index.ts, lib (a.ts)), README.md
const FILES = `<ul>
  <li data-value="src">src
    <ul>
      <li data-value="index">index.ts</li>
      <li data-value="lib">lib<ul><li data-value="a">a.ts</li></ul></li>
    </ul>
  </li>
  <li data-value="readme">README.md</li>
</ul>`;

function tree(list = FILES, attributes = ''): string {
  return `<artui-tree aria-label="Files"${attributes}>${list}</artui-tree>`;
}

function getItem(host: HTMLElement, value: string): HTMLElement {
  return host.querySelector(`li[data-value="${value}"]`) as HTMLElement;
}

function getGroup(item: HTMLElement): HTMLElement {
  return item.querySelector(':scope > ul') as HTMLElement;
}

function getRow(item: HTMLElement): HTMLElement {
  return item.querySelector(':scope > [data-artui-tree-row]') as HTMLElement;
}

function getToggle(item: HTMLElement): HTMLElement {
  return getRow(item).querySelector(':scope > [data-artui-tree-toggle]') as HTMLElement;
}

function getTabStops(host: HTMLElement): string[] {
  return Array.from(host.querySelectorAll('[tabindex="0"]'), (item) => {
    const row = item.matches('a') ? item : item.querySelector(':scope > [data-artui-tree-row]');
    return row?.textContent?.trim() ?? '';
  });
}

async function press(element: HTMLElement, keys: string): Promise<void> {
  const user = userEvent.setup();
  element.focus();
  await user.keyboard(keys);
  await flush();
}

async function click(element: HTMLElement): Promise<void> {
  element.click();
  await flush();
}

function recordExpanded(target: EventTarget): string[][] {
  const changes: string[][] = [];
  target.addEventListener('artui-expanded-change', (event) => {
    changes.push((event as CustomEvent<TreeExpandedChangeDetail>).detail.expanded);
  });
  return changes;
}

function recordSelection(target: EventTarget): string[][] {
  const changes: string[][] = [];
  target.addEventListener('artui-selection-change', (event) => {
    changes.push((event as CustomEvent<TreeSelectionChangeDetail>).detail.value);
  });
  return changes;
}

describe('<artui-tree>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('roles', () => {
    it('gives the top list role="tree"', async () => {
      const host = await mount(tree(), TAG);

      expect(host.querySelector(':scope > ul')).toHaveAttribute('role', 'tree');
    });

    it('moves the name from the host to the tree', async () => {
      const host = await mount(tree(), TAG);

      expect(host.querySelector('[role="tree"]')).toHaveAttribute('aria-label', 'Files');
    });

    it('leaves no name on the host, which has no role', async () => {
      const host = await mount(tree(), TAG);

      expect(host).not.toHaveAttribute('aria-label');
    });

    it('moves aria-labelledby too', async () => {
      const host = await mount(`<h2 id="files">Files</h2><artui-tree aria-labelledby="files">${FILES}</artui-tree>`, TAG);

      expect(host.querySelector('[role="tree"]')).toHaveAttribute('aria-labelledby', 'files');
    });

    it('gives every item role="treeitem"', async () => {
      const host = await mount(tree(), TAG);

      expect(host.querySelectorAll('li[role="treeitem"]')).toHaveLength(5);
    });

    it('gives every nested list role="group"', async () => {
      const host = await mount(tree(), TAG);

      expect(host.querySelectorAll('ul[role="group"]')).toHaveLength(2);
    });

    it('leaves aria-level to the browser, which computes it from the nesting', async () => {
      const host = await mount(tree(), TAG);

      expect(host.querySelector('[aria-level], [aria-setsize], [aria-posinset]')).toBeNull();
    });

    it('wraps the text of an item in a row element', async () => {
      const host = await mount(tree(), TAG);

      expect(getRow(getItem(host, 'src')).textContent?.trim()).toBe('src');
    });

    it('keeps the nested list out of the row', async () => {
      const host = await mount(tree(), TAG);

      expect(getGroup(getItem(host, 'src')).parentElement).toBe(getItem(host, 'src'));
    });

    it('adds a toggle to the row of a parent', async () => {
      const host = await mount(tree(), TAG);

      expect(getToggle(getItem(host, 'src'))).toHaveAttribute('aria-hidden', 'true');
    });

    it('adds no toggle to the row of an end node', async () => {
      const host = await mount(tree(), TAG);

      expect(getToggle(getItem(host, 'readme'))).toBeNull();
    });
  });

  describe('expanded state', () => {
    it('starts every parent closed', async () => {
      const host = await mount(tree(), TAG);

      expect(getItem(host, 'src')).toHaveAttribute('aria-expanded', 'false');
    });

    it('hides the group of a closed parent', async () => {
      const host = await mount(tree(), TAG);

      expect(getGroup(getItem(host, 'src'))).toHaveAttribute('hidden');
    });

    it('gives an end node no aria-expanded', async () => {
      const host = await mount(tree(), TAG);

      expect(getItem(host, 'readme')).not.toHaveAttribute('aria-expanded');
    });

    it('keeps a parent the markup marks aria-expanded="true" open', async () => {
      const host = await mount(tree(FILES.replace('data-value="src"', 'data-value="src" aria-expanded="true"')), TAG);

      expect(getGroup(getItem(host, 'src'))).not.toHaveAttribute('hidden');
    });

    it('opens the parents the host expanded attribute lists', async () => {
      const host = await mount(tree(FILES, ` expanded='["src","lib"]'`), TAG);

      expect(getItem(host, 'lib')).toHaveAttribute('aria-expanded', 'true');
    });

    it('applies a changed expanded attribute', async () => {
      const host = await mount(tree(FILES, ` expanded='["src"]'`), TAG);

      host.setAttribute('expanded', '[]');
      await flush();

      expect(getItem(host, 'src')).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('roving tabindex', () => {
    it('makes the first item the one tab stop', async () => {
      const host = await mount(tree(), TAG);

      expect(getTabStops(host)).toEqual(['src']);
    });

    it('makes the selected item the tab stop', async () => {
      const host = await mount(
        tree(FILES.replace('data-value="readme"', 'data-value="readme" aria-selected="true"'), ' selection-mode="single"'),
        TAG,
      );

      expect(getTabStops(host)).toEqual(['README.md']);
    });

    it('makes the closed parent of the selected item the tab stop', async () => {
      const host = await mount(
        tree(FILES.replace('data-value="a"', 'data-value="a" aria-selected="true"'), ` selection-mode="single" expanded='["src"]'`),
        TAG,
      );

      expect(getTabStops(host)).toEqual(['lib']);
    });

    it('keeps the tab stop on the item that had focus last', async () => {
      const host = await mount(tree(), TAG);

      await press(getItem(host, 'src'), '{ArrowDown}');
      (document.activeElement as HTMLElement).blur();
      await flush();

      expect(getTabStops(host)).toEqual(['README.md']);
    });

    it('moves focus to the parent when its open branch closes around the focused item', async () => {
      const host = await mount(tree(FILES, ` expanded='["src"]'`), TAG);
      getItem(host, 'index').focus();

      host.setAttribute('expanded', '[]');
      await flush();

      expect(document.activeElement).toBe(getItem(host, 'src'));
    });

    it('moves the tab stop to the parent when its branch closes', async () => {
      const host = await mount(tree(FILES, ` expanded='["src"]'`), TAG);
      await press(getItem(host, 'src'), '{ArrowDown}');
      (document.activeElement as HTMLElement).blur();

      host.setAttribute('expanded', '[]');
      await flush();

      expect(getTabStops(host)).toEqual(['src']);
    });
  });

  describe('keyboard', () => {
    it('moves to the next visible item with Down, past closed branches', async () => {
      const host = await mount(tree(), TAG);

      await press(getItem(host, 'src'), '{ArrowDown}');

      expect(document.activeElement).toBe(getItem(host, 'readme'));
    });

    it('moves into an open branch with Down', async () => {
      const host = await mount(tree(FILES, ` expanded='["src"]'`), TAG);

      await press(getItem(host, 'src'), '{ArrowDown}');

      expect(document.activeElement).toBe(getItem(host, 'index'));
    });

    it('stays on the last item with Down', async () => {
      const host = await mount(tree(), TAG);

      await press(getItem(host, 'readme'), '{ArrowDown}');

      expect(document.activeElement).toBe(getItem(host, 'readme'));
    });

    it('moves to the previous item with Up', async () => {
      const host = await mount(tree(), TAG);

      await press(getItem(host, 'readme'), '{ArrowUp}');

      expect(document.activeElement).toBe(getItem(host, 'src'));
    });

    it('moves to the last visible item with End', async () => {
      const host = await mount(tree(FILES, ` expanded='["src"]'`), TAG);

      await press(getItem(host, 'src'), '{End}');

      expect(document.activeElement).toBe(getItem(host, 'readme'));
    });

    it('moves to the first item with Home', async () => {
      const host = await mount(tree(), TAG);

      await press(getItem(host, 'readme'), '{Home}');

      expect(document.activeElement).toBe(getItem(host, 'src'));
    });

    it('opens a closed parent with Right', async () => {
      const host = await mount(tree(), TAG);

      await press(getItem(host, 'src'), '{ArrowRight}');

      expect(getItem(host, 'src')).toHaveAttribute('aria-expanded', 'true');
    });

    it('leaves focus on a parent that Right opens', async () => {
      const host = await mount(tree(), TAG);

      await press(getItem(host, 'src'), '{ArrowRight}');

      expect(document.activeElement).toBe(getItem(host, 'src'));
    });

    it('moves to the first child of an open parent with Right', async () => {
      const host = await mount(tree(FILES, ` expanded='["src"]'`), TAG);

      await press(getItem(host, 'src'), '{ArrowRight}');

      expect(document.activeElement).toBe(getItem(host, 'index'));
    });

    it('closes an open parent with Left', async () => {
      const host = await mount(tree(FILES, ` expanded='["src"]'`), TAG);

      await press(getItem(host, 'src'), '{ArrowLeft}');

      expect(getItem(host, 'src')).toHaveAttribute('aria-expanded', 'false');
    });

    it('moves from a child to its parent with Left', async () => {
      const host = await mount(tree(FILES, ` expanded='["src"]'`), TAG);

      await press(getItem(host, 'index'), '{ArrowLeft}');

      expect(document.activeElement).toBe(getItem(host, 'src'));
    });

    it('opens every closed sibling parent with *', async () => {
      const host = await mount(
        tree(`<ul><li data-value="a">A<ul><li>A1</li></ul></li><li data-value="b">B<ul><li>B1</li></ul></li></ul>`),
        TAG,
      );

      await press(getItem(host, 'a'), '*');

      expect(getItem(host, 'b')).toHaveAttribute('aria-expanded', 'true');
    });

    it('fires artui-expanded-change with every open parent', async () => {
      const host = await mount(tree(FILES, ` expanded='["src"]'`), TAG);
      const changes = recordExpanded(host);

      await press(getItem(host, 'lib'), '{ArrowRight}');

      expect(changes).toEqual([['src', 'lib']]);
    });

    it('moves to the next item that starts with a typed character', async () => {
      const host = await mount(tree(), TAG);

      await press(getItem(host, 'src'), 'r');

      expect(document.activeElement).toBe(getItem(host, 'readme'));
    });

    it('matches several characters typed in quick succession', async () => {
      const host = await mount(
        tree(`<ul><li data-value="rust">rust.toml</li><li data-value="readme">README.md</li><li data-value="read">read.ts</li></ul>`),
        TAG,
      );

      await press(getItem(host, 'rust'), 'rea');

      expect(document.activeElement).toBe(getItem(host, 'readme'));
    });

    it('cycles through the items that start with a repeated character', async () => {
      const host = await mount(
        tree(`<ul><li data-value="rust">rust.toml</li><li data-value="readme">README.md</li><li data-value="read">read.ts</li></ul>`),
        TAG,
      );

      await press(getItem(host, 'rust'), 'rr');

      expect(document.activeElement).toBe(getItem(host, 'read'));
    });

    it('skips items in closed branches when typing', async () => {
      const host = await mount(tree(), TAG);

      await press(getItem(host, 'src'), 'i');

      expect(document.activeElement).toBe(getItem(host, 'src'));
    });
  });

  describe('right to left', () => {
    it('opens a closed parent with Left', async () => {
      const host = await mount(`<div dir="rtl">${tree()}</div>`, TAG);
      Object.defineProperty(host, 'matches', { value: (selector: string): boolean => selector === ':dir(rtl)' });

      await press(getItem(host, 'src'), '{ArrowLeft}');

      expect(getItem(host, 'src')).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('without selection', () => {
    it('gives the items no aria-selected', async () => {
      const host = await mount(tree(), TAG);

      expect(host.querySelector('[aria-selected]')).toBeNull();
    });

    it('opens a parent when its row is clicked', async () => {
      const host = await mount(tree(), TAG);

      await click(getRow(getItem(host, 'src')));

      expect(getItem(host, 'src')).toHaveAttribute('aria-expanded', 'true');
    });

    it('opens a parent with Enter', async () => {
      const host = await mount(tree(), TAG);

      await press(getItem(host, 'src'), '{Enter}');

      expect(getItem(host, 'src')).toHaveAttribute('aria-expanded', 'true');
    });

    it('clicks an end node with Enter, so the page can act on it', async () => {
      const host = await mount(tree(), TAG);
      const onClick = vi.fn();
      getItem(host, 'readme').addEventListener('click', onClick);

      await press(getItem(host, 'readme'), '{Enter}');

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('clicks an end node with Space', async () => {
      const host = await mount(tree(), TAG);
      const onClick = vi.fn();
      getItem(host, 'readme').addEventListener('click', onClick);

      await press(getItem(host, 'readme'), ' ');

      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  describe('single selection', () => {
    const SINGLE = ' selection-mode="single"';

    it('marks every item aria-selected="false" at first', async () => {
      const host = await mount(tree(FILES, SINGLE), TAG);

      expect(host.querySelectorAll('[aria-selected="false"]')).toHaveLength(5);
    });

    it('selects an item with Enter', async () => {
      const host = await mount(tree(FILES, SINGLE), TAG);

      await press(getItem(host, 'readme'), '{Enter}');

      expect(getItem(host, 'readme')).toHaveAttribute('aria-selected', 'true');
    });

    it('selects an item with Space', async () => {
      const host = await mount(tree(FILES, SINGLE), TAG);

      await press(getItem(host, 'readme'), ' ');

      expect(getItem(host, 'readme')).toHaveAttribute('aria-selected', 'true');
    });

    it('does not select the item focus moves to', async () => {
      const host = await mount(tree(FILES, SINGLE), TAG);

      await press(getItem(host, 'src'), '{ArrowDown}');

      expect(getItem(host, 'readme')).toHaveAttribute('aria-selected', 'false');
    });

    it('unselects the item selected before', async () => {
      const host = await mount(tree(FILES.replace('data-value="src"', 'data-value="src" aria-selected="true"'), SINGLE), TAG);

      await click(getRow(getItem(host, 'readme')));

      expect(getItem(host, 'src')).toHaveAttribute('aria-selected', 'false');
    });

    it('selects a parent row on click without opening it', async () => {
      const host = await mount(tree(FILES, SINGLE), TAG);

      await click(getRow(getItem(host, 'src')));

      expect(getItem(host, 'src')).toHaveAttribute('aria-expanded', 'false');
    });

    it('opens a parent when its toggle is clicked', async () => {
      const host = await mount(tree(FILES, SINGLE), TAG);

      await click(getToggle(getItem(host, 'src')));

      expect(getItem(host, 'src')).toHaveAttribute('aria-expanded', 'true');
    });

    it('does not select a parent whose toggle is clicked', async () => {
      const host = await mount(tree(FILES, SINGLE), TAG);

      await click(getToggle(getItem(host, 'src')));

      expect(getItem(host, 'src')).toHaveAttribute('aria-selected', 'false');
    });

    it('fires artui-selection-change with the selected value', async () => {
      const host = await mount(tree(FILES, SINGLE), TAG);
      const changes = recordSelection(host);

      await click(getRow(getItem(host, 'readme')));

      expect(changes).toEqual([['readme']]);
    });

    it('fires nothing when the selected item is chosen again', async () => {
      const host = await mount(tree(FILES.replace('data-value="readme"', 'data-value="readme" aria-selected="true"'), SINGLE), TAG);
      const changes = recordSelection(host);

      await click(getRow(getItem(host, 'readme')));

      expect(changes).toEqual([]);
    });

    it('selects the item the host value names', async () => {
      const host = await mount(tree(FILES, `${SINGLE} value="readme"`), TAG);

      expect(getItem(host, 'readme')).toHaveAttribute('aria-selected', 'true');
    });

    it('falls back to the text when an item has no data-value', async () => {
      const host = await mount(tree('<ul><li>One</li><li>Two</li></ul>', `${SINGLE} value="Two"`), TAG);

      expect(host.querySelectorAll('li')[1]).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('multiple selection', () => {
    const MULTIPLE = ' selection-mode="multiple"';

    it('marks the tree aria-multiselectable', async () => {
      const host = await mount(tree(FILES, MULTIPLE), TAG);

      expect(host.querySelector('[role="tree"]')).toHaveAttribute('aria-multiselectable', 'true');
    });

    it('toggles the focused item with Space', async () => {
      const host = await mount(tree(FILES, MULTIPLE), TAG);

      await press(getItem(host, 'readme'), ' ');

      expect(getItem(host, 'readme')).toHaveAttribute('aria-selected', 'true');
    });

    it('keeps the other selected items', async () => {
      const host = await mount(tree(FILES, `${MULTIPLE} value='["src"]'`), TAG);

      await press(getItem(host, 'readme'), ' ');

      expect(getItem(host, 'src')).toHaveAttribute('aria-selected', 'true');
    });

    it('unselects a selected item with Space', async () => {
      const host = await mount(tree(FILES, `${MULTIPLE} value='["readme"]'`), TAG);

      await press(getItem(host, 'readme'), ' ');

      expect(getItem(host, 'readme')).toHaveAttribute('aria-selected', 'false');
    });

    it('fires artui-selection-change with every selected value in order', async () => {
      const host = await mount(tree(FILES, `${MULTIPLE} value='["readme"]'`), TAG);
      const changes = recordSelection(host);

      await click(getRow(getItem(host, 'src')));

      expect(changes).toEqual([['src', 'readme']]);
    });
  });

  describe('links', () => {
    const LINKS = `<ul>
      <li><a href="#home" aria-current="page">Home</a></li>
      <li><a href="#about">About</a><ul><li><a href="#team">Team</a></li></ul></li>
    </ul>`;

    function getLink(host: HTMLElement, text: string): HTMLAnchorElement {
      return Array.from(host.querySelectorAll('a')).find((link) => link.textContent?.trim() === text) as HTMLAnchorElement;
    }

    it('makes the link the treeitem', async () => {
      const host = await mount(tree(LINKS), TAG);

      expect(getLink(host, 'About')).toHaveAttribute('role', 'treeitem');
    });

    it('takes the role off the list item around a link', async () => {
      const host = await mount(tree(LINKS), TAG);

      expect(getLink(host, 'About').parentElement).toHaveAttribute('role', 'none');
    });

    it('lets a link own its group, which is not inside it', async () => {
      const host = await mount(tree(LINKS), TAG);
      const group = getLink(host, 'About').nextElementSibling as HTMLElement;

      expect(getLink(host, 'About')).toHaveAttribute('aria-owns', group.id);
    });

    it('puts aria-expanded on the link', async () => {
      const host = await mount(tree(LINKS), TAG);

      expect(getLink(host, 'About')).toHaveAttribute('aria-expanded', 'false');
    });

    it('makes the current page the tab stop', async () => {
      const host = await mount(tree(LINKS.replace(' aria-current="page"', '').replace('href="#team"', 'href="#team" aria-current="page"'), ' expanded=\'["About"]\''), TAG);

      expect(getTabStops(host)).toEqual(['Team']);
    });

    it('makes the closed parent of the current page the tab stop', async () => {
      const host = await mount(tree(LINKS.replace(' aria-current="page"', '').replace('href="#team"', 'href="#team" aria-current="page"')), TAG);

      expect(getTabStops(host)).toEqual(['About']);
    });

    it('clicks the link with Space', async () => {
      const host = await mount(tree(LINKS), TAG);
      const onClick = vi.fn((event: Event) => event.preventDefault());
      getLink(host, 'Home').addEventListener('click', onClick);

      await press(getLink(host, 'Home'), ' ');

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('opens a link parent when its toggle is clicked', async () => {
      const host = await mount(tree(LINKS), TAG);
      const toggle = getLink(host, 'About').querySelector('[data-artui-tree-toggle]') as HTMLElement;

      await click(toggle);

      expect(getLink(host, 'About')).toHaveAttribute('aria-expanded', 'true');
    });

    it('does not follow the link when its toggle is clicked', async () => {
      const host = await mount(tree(LINKS), TAG);
      const toggle = getLink(host, 'About').querySelector('[data-artui-tree-toggle]') as HTMLElement;
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });

      toggle.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('warns when every item is a link inside a <nav>', async () => {
      await mount(`<nav aria-label="Site">${tree(LINKS)}</nav>`, TAG);

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('<artui-nav>'));
    });
  });

  describe('misuse', () => {
    it('reports a tree without a name', async () => {
      const host = await mount(`<artui-tree>${FILES}</artui-tree>`, TAG);

      expect(host.getAttribute(ERROR)).toContain('no accessible name');
    });

    it('reports a tree with both aria-label and aria-labelledby', async () => {
      const host = await mount(`<h2 id="t">Files</h2><artui-tree aria-label="Files" aria-labelledby="t">${FILES}</artui-tree>`, TAG);

      expect(host.getAttribute(ERROR)).toContain('both aria-label and aria-labelledby');
    });

    it('reports a host without a list', async () => {
      const host = await mount('<artui-tree aria-label="Files"><div>src</div></artui-tree>', TAG);

      expect(host.getAttribute(ERROR)).toContain('<ul>');
    });

    it('reports a nested list outside an <li>', async () => {
      const host = await mount(tree('<ul><li>src</li><ul><li>index.ts</li></ul></ul>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('outside an <li>');
    });

    it('reports an item without text', async () => {
      const host = await mount(tree('<ul><li data-value="a"></li></ul>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('no text');
    });

    it('reports a button inside an item', async () => {
      const host = await mount(tree('<ul><li>src <button type="button">Delete</button></li></ul>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('cannot reach');
    });

    it('reports two links in one item', async () => {
      const host = await mount(tree('<ul><li><a href="#a">A</a><a href="#b">B</a></li></ul>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('cannot reach');
    });

    it('reports text beside the link of a link item', async () => {
      const host = await mount(tree('<ul><li><a href="#a">About</a> (new)</li></ul>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('inside the <a>');
    });

    it('reports a link in a tree that selects', async () => {
      const host = await mount(tree('<ul><li><a href="#a">About</a></li></ul>', ' selection-mode="single"'), TAG);

      expect(host.getAttribute(ERROR)).toContain('aria-current');
    });

    it('reports an unknown selection-mode', async () => {
      const host = await mount(tree(FILES, ' selection-mode="many"'), TAG);

      expect(host.getAttribute(ERROR)).toContain('selection-mode="many"');
    });

    it('reports two parents with the same value', async () => {
      const host = await mount(tree('<ul><li>src<ul><li>a</li></ul></li><li>src<ul><li>b</li></ul></li></ul>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('"src"');
    });

    it('reports two items selected in single mode', async () => {
      const host = await mount(
        tree('<ul><li aria-selected="true">A</li><li aria-selected="true">B</li></ul>', ' selection-mode="single"'),
        TAG,
      );

      expect(host.getAttribute(ERROR)).toContain('2 items');
    });

    it('reports a value that names no item', async () => {
      const host = await mount(tree(FILES, ' selection-mode="single" value="nope"'), TAG);

      expect(host.getAttribute(ERROR)).toContain('"nope"');
    });

    it('reports an expanded value that names an end node', async () => {
      const host = await mount(tree(FILES, ` expanded='["readme"]'`), TAG);

      expect(host.getAttribute(ERROR)).toContain('"readme"');
    });

    it('accepts a correct tree', async () => {
      const host = await mount(tree(), TAG);

      expect(host).not.toHaveAttribute(ERROR);
    });
  });
});
