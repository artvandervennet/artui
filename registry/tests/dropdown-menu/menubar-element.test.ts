import userEvent from '@testing-library/user-event';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/dropdown-menu/menubar-element';
import { mount } from '../helpers';
import { POPOVER_OPEN, installPlatformShims } from '../platform-shims';

const ERROR = 'data-artui-error';

const BAR = `
  <artui-menubar aria-label="Document">
    <button commandfor="file" command="toggle-popover">File</button>
    <div id="file" popover>
      <div focusgroup="menu nomemory">
        <button>New</button>
        <button>Open</button>
        <button commandfor="recent" command="toggle-popover">Recent</button>
        <div id="recent" popover>
          <div focusgroup="menu nomemory">
            <button>report.pdf</button>
          </div>
        </div>
      </div>
    </div>
    <button commandfor="edit" command="toggle-popover">Edit</button>
    <div id="edit" popover>
      <div focusgroup="menu nomemory">
        <button>Undo</button>
        <button>Redo</button>
      </div>
    </div>
    <button commandfor="view" command="toggle-popover">View</button>
    <div id="view" popover>
      <div focusgroup="menu nomemory">
        <button>Zoom in</button>
      </div>
    </div>
  </artui-menubar>
  <button>After</button>`;

function byId(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement;
}

function getButton(name: string): HTMLButtonElement {
  return [...document.querySelectorAll('button')].find(
    (button) => button.textContent === name,
  ) as HTMLButtonElement;
}

async function focusAndPress(name: string, keys: string): Promise<void> {
  getButton(name).focus();
  await userEvent.keyboard(keys);
}

function hoverWithMouse(element: Element): void {
  element.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
}

describe('<artui-menubar>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    Element.prototype.getBoundingClientRect = vi
      .fn()
      .mockReturnValue({ top: 100, left: 50, width: 120, height: 40, bottom: 140, right: 170 });
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('wiring the markup', () => {
    it('makes the host a menubar', async () => {
      const host = await mount(BAR, 'artui-menubar');

      expect(host).toHaveAttribute('role', 'menubar');
    });

    it('makes each button an item of the menubar', async () => {
      await mount(BAR, 'artui-menubar');

      expect(getButton('Edit')).toHaveAttribute('role', 'menuitem');
    });

    it('marks each button as opening a menu', async () => {
      await mount(BAR, 'artui-menubar');

      expect(getButton('Edit')).toHaveAttribute('aria-haspopup', 'menu');
    });

    it('puts the first button in the Tab order', async () => {
      await mount(BAR, 'artui-menubar');

      expect(getButton('File')).toHaveAttribute('tabindex', '0');
    });

    it('takes the other buttons out of the Tab order', async () => {
      await mount(BAR, 'artui-menubar');

      expect(getButton('Edit')).toHaveAttribute('tabindex', '-1');
    });

    it('moves the Tab stop to the button that gets focus', async () => {
      await mount(BAR, 'artui-menubar');

      getButton('View').focus();

      expect(getButton('View')).toHaveAttribute('tabindex', '0');
    });

    it('takes the button focus left out of the Tab order', async () => {
      await mount(BAR, 'artui-menubar');

      getButton('View').focus();

      expect(getButton('File')).toHaveAttribute('tabindex', '-1');
    });

    it('leaves a role the author gave the host', async () => {
      const host = await mount(BAR.replace('<artui-menubar', '<artui-menubar role="toolbar"'), 'artui-menubar');

      expect(host).toHaveAttribute('role', 'toolbar');
    });

    it('is one Tab stop', async () => {
      await mount(`<button>Before</button>${BAR}`, 'artui-menubar');
      getButton('Before').focus();

      await userEvent.tab();
      await userEvent.tab();

      expect(document.activeElement).toBe(getButton('After'));
    });
  });

  describe('keyboard on the bar', () => {
    it('moves to the next button with ArrowRight', async () => {
      await mount(BAR, 'artui-menubar');

      await focusAndPress('File', '{ArrowRight}');

      expect(document.activeElement).toBe(getButton('Edit'));
    });

    it('opens no menu when ArrowRight moves on from a closed one', async () => {
      await mount(BAR, 'artui-menubar');

      await focusAndPress('File', '{ArrowRight}');

      expect(byId('edit')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('wraps from the first button to the last with ArrowLeft', async () => {
      await mount(BAR, 'artui-menubar');

      await focusAndPress('File', '{ArrowLeft}');

      expect(document.activeElement).toBe(getButton('View'));
    });

    it('swaps Left and Right in a right-to-left page', async () => {
      await mount(BAR.replace('<artui-menubar', '<artui-menubar dir="rtl"'), 'artui-menubar');

      await focusAndPress('File', '{ArrowLeft}');

      expect(document.activeElement).toBe(getButton('Edit'));
    });

    it('moves to the last button with End', async () => {
      await mount(BAR, 'artui-menubar');

      await focusAndPress('File', '{End}');

      expect(document.activeElement).toBe(getButton('View'));
    });

    it('moves to the first button with Home', async () => {
      await mount(BAR, 'artui-menubar');

      await focusAndPress('View', '{Home}');

      expect(document.activeElement).toBe(getButton('File'));
    });

    it('moves to the button that starts with a typed letter', async () => {
      await mount(BAR, 'artui-menubar');

      await focusAndPress('File', 'v');

      expect(document.activeElement).toBe(getButton('View'));
    });

    it('skips a disabled button', async () => {
      await mount(BAR.replace('command="toggle-popover">Edit', 'command="toggle-popover" disabled>Edit'), 'artui-menubar');

      await focusAndPress('File', '{ArrowRight}');

      expect(document.activeElement).toBe(getButton('View'));
    });

    it('opens the menu on its first item with ArrowDown', async () => {
      await mount(BAR, 'artui-menubar');

      await focusAndPress('Edit', '{ArrowDown}');

      expect(document.activeElement).toBe(getButton('Undo'));
    });

    it('opens the menu on its last item with ArrowUp', async () => {
      await mount(BAR, 'artui-menubar');

      await focusAndPress('Edit', '{ArrowUp}');

      expect(document.activeElement).toBe(getButton('Redo'));
    });

    it('opens the menu on its first item with Enter', async () => {
      await mount(BAR, 'artui-menubar');

      await focusAndPress('Edit', '{Enter}');

      expect(document.activeElement).toBe(getButton('Undo'));
    });

    it('enters a shown menu on Enter instead of closing it', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('File', '{ArrowDown}{ArrowRight}');

      await userEvent.keyboard('{Enter}');

      expect(document.activeElement).toBe(getButton('Undo'));
    });

    it('closes a shown menu on Tab', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('File', '{ArrowDown}{ArrowRight}');

      await userEvent.tab();

      expect(byId('edit')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('leaves the bar on Tab from a shown menu', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('File', '{ArrowDown}{ArrowRight}');

      await userEvent.tab();

      expect(document.activeElement).toBe(getButton('After'));
    });
  });

  describe('keyboard in a menu', () => {
    it('moves to the next button on ArrowRight', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('File', '{ArrowDown}');

      await userEvent.keyboard('{ArrowRight}');

      expect(document.activeElement).toBe(getButton('Edit'));
    });

    it('shows the next menu on ArrowRight', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('File', '{ArrowDown}');

      await userEvent.keyboard('{ArrowRight}');

      expect(byId('edit')).toHaveAttribute(POPOVER_OPEN);
    });

    it('closes the menu it leaves on ArrowRight', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('File', '{ArrowDown}');

      await userEvent.keyboard('{ArrowRight}');

      expect(byId('file')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('moves to the previous button on ArrowLeft', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('Edit', '{ArrowDown}');

      await userEvent.keyboard('{ArrowLeft}');

      expect(document.activeElement).toBe(getButton('File'));
    });

    it('opens a submenu on ArrowRight', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('File', '{ArrowUp}');

      await userEvent.keyboard('{ArrowRight}');

      expect(document.activeElement).toBe(getButton('report.pdf'));
    });

    it('moves from a submenu to the next button on ArrowRight', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('File', '{ArrowUp}{ArrowRight}');

      await userEvent.keyboard('{ArrowRight}');

      expect(document.activeElement).toBe(getButton('Edit'));
    });

    it('closes every level it leaves on ArrowRight from a submenu', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('File', '{ArrowUp}{ArrowRight}');

      await userEvent.keyboard('{ArrowRight}');

      expect(byId('recent')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('closes only the submenu on ArrowLeft', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('File', '{ArrowUp}{ArrowRight}');

      await userEvent.keyboard('{ArrowLeft}');

      expect(document.activeElement).toBe(getButton('Recent'));
    });

    it('returns focus to the bar button on Escape', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('Edit', '{ArrowDown}');

      await userEvent.keyboard('{Escape}');

      expect(document.activeElement).toBe(getButton('Edit'));
    });

    it('returns focus to the bar button when an item is activated', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('Edit', '{ArrowDown}');

      await userEvent.keyboard('{Enter}');

      expect(document.activeElement).toBe(getButton('Edit'));
    });

    it('closes the menu when an item is activated', async () => {
      await mount(BAR, 'artui-menubar');
      await focusAndPress('Edit', '{ArrowDown}');

      await userEvent.keyboard('{Enter}');

      expect(byId('edit')).not.toHaveAttribute(POPOVER_OPEN);
    });
  });

  describe('switching menus', () => {
    it('switches to the menu of a button that gets focus while one is open', async () => {
      await mount(BAR, 'artui-menubar');
      await userEvent.click(getButton('File'));

      getButton('View').focus();

      expect(byId('view')).toHaveAttribute(POPOVER_OPEN);
    });

    it('closes the open menu when it switches', async () => {
      await mount(BAR, 'artui-menubar');
      await userEvent.click(getButton('File'));

      getButton('View').focus();

      expect(byId('file')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('switches to the menu of a button the mouse points at while one is open', async () => {
      await mount(BAR, 'artui-menubar');
      await userEvent.click(getButton('File'));

      hoverWithMouse(getButton('Edit'));

      expect(byId('edit')).toHaveAttribute(POPOVER_OPEN);
    });

    it('opens nothing when the mouse points at a button while no menu is open', async () => {
      await mount(BAR, 'artui-menubar');

      hoverWithMouse(getButton('Edit'));

      expect(byId('edit')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('opens the clicked menu and not the one before', async () => {
      await mount(BAR, 'artui-menubar');
      await userEvent.click(getButton('File'));

      await userEvent.click(getButton('Edit'));

      expect(byId('edit')).toHaveAttribute(POPOVER_OPEN);
    });

    it('fires no open-change event', async () => {
      const host = await mount(BAR, 'artui-menubar');
      const listener = vi.fn();
      host.addEventListener('artui-open-change', listener);

      await userEvent.click(getButton('File'));

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('misuse in development', () => {
    it('accepts a complete menubar', async () => {
      const host = await mount(BAR, 'artui-menubar');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a menubar without a name', async () => {
      const host = await mount(BAR.replace(' aria-label="Document"', ''), 'artui-menubar');

      expect(host).toHaveAttribute(ERROR, 'The menubar has no accessible name. Add aria-label or aria-labelledby.');
    });

    it('reports a menubar without menus', async () => {
      const host = await mount('<artui-menubar aria-label="Document"></artui-menubar>', 'artui-menubar');

      expect(host).toHaveAttribute(
        ERROR,
        'It needs menus: for each one a <button commandfor="menu-id" command="toggle-popover"> and, right after it, the popover it opens.',
      );
    });

    it('points a row of links to <artui-nav>', async () => {
      const host = await mount(
        '<artui-menubar aria-label="Site"><a href="/">Home</a><a href="/blog">Blog</a></artui-menubar>',
        'artui-menubar',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'A menubar is for application commands such as File and Edit. For a row of site links, use <artui-nav>.',
      );
    });

    it('reports a context area in a menubar', async () => {
      const host = await mount(
        BAR.replace('<artui-menubar aria-label="Document">', '<artui-menubar aria-label="Document"><div data-artui-context-trigger><button>a</button></div>'),
        'artui-menubar',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'A menubar opens its menus from its buttons. Put the [data-artui-context-trigger] area in its own <artui-menu>.',
      );
    });

    it('names the host in a broken commandfor', async () => {
      const host = await mount(BAR.replace('commandfor="edit"', 'commandfor="edt"'), 'artui-menubar');

      expect(host).toHaveAttribute(
        ERROR,
        'commandfor="edt" does not point at a popover inside this <artui-menubar>. Give the menu id="edt" and the popover attribute.',
      );
    });
  });
});
