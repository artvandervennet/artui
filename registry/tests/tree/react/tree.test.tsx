import { act, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Tree } from '../../../components/tree/react/tree';
import { flush, hydrate } from '../../helpers';

function getItem(value: string, root: ParentNode = document): HTMLElement {
  return root.querySelector(`li[data-value="${value}"]`) as HTMLElement;
}

function getRow(item: HTMLElement): HTMLElement {
  return item.querySelector(':scope > [data-artui-tree-row]') as HTMLElement;
}

async function settle(): Promise<void> {
  await act(async () => {
    await flush();
  });
}

async function press(element: HTMLElement, keys: string): Promise<void> {
  const user = userEvent.setup();
  element.focus();
  await user.keyboard(keys);
  await settle();
}

async function userClick(element: HTMLElement): Promise<void> {
  await act(async () => {
    element.click();
    await flush();
  });
}

function Files({ defaultExpanded = false }: { defaultExpanded?: boolean }) {
  return (
    <>
      <Tree.Item value="src" label="src" defaultExpanded={defaultExpanded}>
        <Tree.Item value="index">index.ts</Tree.Item>
      </Tree.Item>
      <Tree.Item value="readme">README.md</Tree.Item>
    </>
  );
}

describe('Tree', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders the name on the list with role="tree"', () => {
      render(
        <Tree aria-label="Files">
          <Files />
        </Tree>,
      );

      expect(document.querySelector('artui-tree > ul[role="tree"]')).toHaveAttribute('aria-label', 'Files');
    });

    it('renders a parent closed, with its group hidden, in the server HTML', () => {
      const html = renderToString(
        <Tree aria-label="Files">
          <Files />
        </Tree>,
      );

      expect(html).toContain('role="group" hidden=""');
    });

    it('renders a parent with defaultExpanded open in the server HTML', () => {
      const html = renderToString(
        <Tree aria-label="Files">
          <Files defaultExpanded />
        </Tree>,
      );

      expect(html).toContain('aria-expanded="true"');
    });

    it('opens the parents the tree lists in defaultExpanded', () => {
      render(
        <Tree aria-label="Files" defaultExpanded={['src']}>
          <Files />
        </Tree>,
      );

      expect(getItem('src')).toHaveAttribute('aria-expanded', 'true');
    });

    it('renders the text of a leaf in its row', () => {
      render(
        <Tree aria-label="Files">
          <Files />
        </Tree>,
      );

      expect(getRow(getItem('readme'))).toHaveTextContent('README.md');
    });

    it('renders a link item with the link as the treeitem', () => {
      render(
        <Tree aria-label="Pages">
          <Tree.Item value="home" href="/home">
            Home
          </Tree.Item>
        </Tree>,
      );

      expect(document.querySelector('a[href="/home"]')).toHaveAttribute('role', 'treeitem');
    });

    it('renders aria-selected in single mode', () => {
      render(
        <Tree aria-label="Files" selectionMode="single" defaultValue="readme">
          <Files />
        </Tree>,
      );

      expect(getItem('readme')).toHaveAttribute('aria-selected', 'true');
    });

    it('renders no aria-selected without a selection mode', () => {
      render(
        <Tree aria-label="Files">
          <Files />
        </Tree>,
      );

      expect(document.querySelector('[aria-selected]')).toBeNull();
    });

    it('renders aria-multiselectable in multiple mode', () => {
      render(
        <Tree aria-label="Files" selectionMode="multiple" defaultValue={['readme']}>
          <Files />
        </Tree>,
      );

      expect(document.querySelector('[role="tree"]')).toHaveAttribute('aria-multiselectable', 'true');
    });

    it('passes a correct tree without reporting misuse', async () => {
      render(
        <Tree aria-label="Files">
          <Files />
        </Tree>,
      );
      await settle();

      expect(document.querySelector('artui-tree')).not.toHaveAttribute('data-artui-error');
    });

    it('throws when Tree.Item is rendered outside Tree', () => {
      expect(() => render(<Tree.Item value="a">A</Tree.Item>)).toThrow('<Tree.Item> must be rendered inside <Tree>');
    });
  });

  describe('hydration', () => {
    it('hydrates the server HTML without errors', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(
        <Tree aria-label="Files" selectionMode="single" defaultValue="index" defaultExpanded={['src']}>
          <Files />
        </Tree>,
        { onRecoverableError },
      );

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('logs no hydration mismatch', async () => {
      await hydrate(
        <Tree aria-label="Files" selectionMode="single" defaultValue="index" defaultExpanded={['src']}>
          <Files />
        </Tree>,
      );

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('leaves the structure the element would make alone', async () => {
      const { container } = await hydrate(
        <Tree aria-label="Files">
          <Files />
        </Tree>,
      );

      expect(container.querySelectorAll('[data-artui-tree-row]')).toHaveLength(3);
    });
  });

  describe('events', () => {
    it('calls onValueChange with the selected value in single mode', async () => {
      const onValueChange = vi.fn();
      render(
        <Tree aria-label="Files" selectionMode="single" onValueChange={onValueChange}>
          <Files />
        </Tree>,
      );
      await settle();

      await userClick(getRow(getItem('readme')));

      expect(onValueChange).toHaveBeenCalledWith('readme');
    });

    it('calls onValueChange with the list in multiple mode', async () => {
      const onValueChange = vi.fn();
      render(
        <Tree aria-label="Files" selectionMode="multiple" defaultValue={['src']} onValueChange={onValueChange}>
          <Files />
        </Tree>,
      );
      await settle();

      await userClick(getRow(getItem('readme')));

      expect(onValueChange).toHaveBeenCalledWith(['src', 'readme']);
    });

    it('calls onExpandedChange with every open parent', async () => {
      const onExpandedChange = vi.fn();
      render(
        <Tree aria-label="Files" onExpandedChange={onExpandedChange}>
          <Files />
        </Tree>,
      );
      await settle();

      await press(getItem('src'), '{ArrowRight}');

      expect(onExpandedChange).toHaveBeenCalledWith(['src']);
    });

    it('calls an item onClick on Enter', async () => {
      const onClick = vi.fn();
      render(
        <Tree aria-label="Actions">
          <Tree.Item value="new" onClick={onClick}>
            New file
          </Tree.Item>
        </Tree>,
      );
      await settle();

      await press(getItem('new'), '{Enter}');

      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  it('does not call a parent onClick for a click in its child', async () => {
    const onClick = vi.fn();
    render(
      <Tree aria-label="Files" defaultExpanded={['src']}>
        <Tree.Item value="src" label="src" onClick={onClick}>
          <Tree.Item value="index">index.ts</Tree.Item>
        </Tree.Item>
      </Tree>,
    );
    await settle();

    await userClick(getRow(getItem('index')));

    expect(onClick).not.toHaveBeenCalled();
  });

  describe('controlled', () => {
    function Controlled() {
      const [value, setValue] = useState('readme');
      return (
        <>
          <Tree aria-label="Files" selectionMode="single" value={value} onValueChange={setValue}>
            <Files />
          </Tree>
          <button type="button" onClick={() => setValue('src')}>
            Pick src
          </button>
        </>
      );
    }

    it('selects the item the state names after the state changes', async () => {
      render(<Controlled />);
      await settle();

      await userClick(document.querySelector('button') as HTMLButtonElement);

      expect(getItem('src')).toHaveAttribute('aria-selected', 'true');
    });

    it('unselects the item the state named before', async () => {
      render(<Controlled />);
      await settle();

      await userClick(document.querySelector('button') as HTMLButtonElement);

      expect(getItem('readme')).toHaveAttribute('aria-selected', 'false');
    });

    it('closes a parent the controlled expanded no longer lists', async () => {
      function ControlledExpanded() {
        const [expanded, setExpanded] = useState(['src']);
        return (
          <>
            <Tree aria-label="Files" expanded={expanded} onExpandedChange={setExpanded}>
              <Files />
            </Tree>
            <button type="button" onClick={() => setExpanded([])}>
              Collapse all
            </button>
          </>
        );
      }
      render(<ControlledExpanded />);
      await settle();

      await userClick(document.querySelector('button') as HTMLButtonElement);

      expect(getItem('src')).toHaveAttribute('aria-expanded', 'false');
    });
  });
});
