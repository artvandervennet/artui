import userEvent from '@testing-library/user-event';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/dropdown-menu/dropdown-menu-element';
import { flush, mount } from '../helpers';
import { POPOVER_OPEN, installPlatformShims } from '../platform-shims';

const ERROR = 'data-artui-error';

const MENU = `
  <artui-menu>
    <button commandfor="account" command="toggle-popover">Account</button>
    <div id="account" popover>
      <div focusgroup="menu nomemory">
        <button>Profile</button>
        <button>Settings</button>
        <hr>
        <button aria-disabled="true">Billing</button>
        <button commandfor="theme" command="toggle-popover">Theme</button>
        <div id="theme" popover>
          <div focusgroup="menu nomemory">
            <button>Light</button>
            <button>Dark</button>
          </div>
        </div>
      </div>
    </div>
  </artui-menu>`;

function byId(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement;
}

function getButton(name: string): HTMLButtonElement {
  return [...document.querySelectorAll('button')].find(
    (button) => button.textContent === name,
  ) as HTMLButtonElement;
}

function getGroup(menuId: string): HTMLElement {
  return byId(menuId).querySelector(':scope > [focusgroup]') as HTMLElement;
}

function withMenuItems(items: string): string {
  return `<artui-menu><button commandfor="m" command="toggle-popover">Account</button><div id="m" popover><div focusgroup="menu nomemory">${items}</div></div></artui-menu>`;
}

function withPopover(popover: string): string {
  return `<artui-menu><button commandfor="m" command="toggle-popover">Account</button>${popover}</artui-menu>`;
}

// Enter on the focused trigger: a click without a pointer press, as a browser sends it.
async function openWithKeyboard(): Promise<void> {
  getButton('Account').focus();
  await userEvent.keyboard('{Enter}');
}

async function enterSubmenu(): Promise<void> {
  await openWithKeyboard();
  getButton('Theme').focus();
  await userEvent.keyboard('{ArrowRight}');
}

// Where the browser supports focusgroup, `focusGroup` is on HTMLElement.prototype.
function emulateNativeFocusgroup(): void {
  Object.defineProperty(HTMLElement.prototype, 'focusGroup', { configurable: true, value: '' });
}

interface Box {
  top?: number;
  left?: number;
  width?: number;
  height?: number;
}

function toRect({ top = 100, left = 50, width = 120, height = 40 }: Box): Partial<DOMRect> {
  return { top, left, width, height, bottom: top + height, right: left + width };
}

// jsdom lays nothing out. Every element gets this box unless it has its own.
function setEveryBox(box: Box): void {
  Element.prototype.getBoundingClientRect = vi.fn().mockReturnValue(toRect(box));
}

function setBox(element: Element, box: Box): void {
  element.getBoundingClientRect = vi.fn().mockReturnValue(toRect(box));
}

// Measuring lays the menu out, and a browser drops the scroll position of a
// box that does not overflow, as the menu without its height limit.
function emulateScrollClamping(menu: HTMLElement, box: Box): void {
  let position = 0;
  Object.defineProperty(menu, 'scrollTop', {
    configurable: true,
    get: () => position,
    set: (value: number) => {
      position = value;
    },
  });
  menu.getBoundingClientRect = vi.fn(() => {
    if (menu.style.maxHeight === '') position = 0;
    return toRect(box) as DOMRect;
  });
}

function setViewport(width: number, height: number): void {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
}

describe('<artui-menu>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    setEveryBox({});
    setViewport(1024, 768);
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
    Reflect.deleteProperty(HTMLElement.prototype, 'focusGroup');
  });

  describe('wiring the markup', () => {
    it('marks the trigger as opening a menu', async () => {
      await mount(MENU, 'artui-menu');

      expect(getButton('Account')).toHaveAttribute('aria-haspopup', 'menu');
    });

    it('marks a closed trigger as collapsed', async () => {
      await mount(MENU, 'artui-menu');

      expect(getButton('Account')).toHaveAttribute('aria-expanded', 'false');
    });

    it('points the trigger at its menu', async () => {
      await mount(MENU, 'artui-menu');

      expect(getButton('Account')).toHaveAttribute('aria-controls', 'account');
    });

    it('names the menu after its trigger', async () => {
      await mount(MENU, 'artui-menu');

      expect(getGroup('account')).toHaveAttribute('aria-labelledby', getButton('Account').id);
    });

    it('keeps an aria-label the author gave the menu', async () => {
      await mount(
        withPopover(
          '<div id="m" popover><div focusgroup="menu nomemory" aria-label="Account actions"><button>Profile</button></div></div>',
        ),
        'artui-menu',
      );

      expect(getGroup('m')).not.toHaveAttribute('aria-labelledby');
    });

    it('wires a submenu trigger the same way', async () => {
      await mount(MENU, 'artui-menu');

      expect(getButton('Theme')).toHaveAttribute('aria-controls', 'theme');
    });

    it('hides a separator from assistive technology', async () => {
      await mount(MENU, 'artui-menu');

      expect(document.querySelector('hr')).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('without native focusgroup', () => {
    it('gives the focusgroup the menu role', async () => {
      await mount(MENU, 'artui-menu');

      expect(getGroup('account')).toHaveAttribute('role', 'menu');
    });

    it('gives each item the menuitem role', async () => {
      await mount(MENU, 'artui-menu');

      expect(getButton('Profile')).toHaveAttribute('role', 'menuitem');
    });

    it('gives a submenu trigger the menuitem role', async () => {
      await mount(MENU, 'artui-menu');

      expect(getButton('Theme')).toHaveAttribute('role', 'menuitem');
    });

    it('takes menu items out of the Tab order', async () => {
      await mount(MENU, 'artui-menu');

      expect(getButton('Profile')).toHaveAttribute('tabindex', '-1');
    });
  });

  describe('with native focusgroup', () => {
    it('leaves the menu role to the browser', async () => {
      emulateNativeFocusgroup();
      await mount(MENU, 'artui-menu');

      expect(getGroup('account')).not.toHaveAttribute('role');
    });

    it('leaves the item roles to the browser', async () => {
      emulateNativeFocusgroup();
      await mount(MENU, 'artui-menu');

      expect(getButton('Profile')).not.toHaveAttribute('role');
    });

    it('leaves the Tab order to the browser', async () => {
      emulateNativeFocusgroup();
      await mount(MENU, 'artui-menu');

      expect(getButton('Profile')).not.toHaveAttribute('tabindex');
    });

    it('leaves ArrowDown to the browser', async () => {
      emulateNativeFocusgroup();
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{ArrowDown}');

      expect(document.activeElement).toBe(getButton('Profile'));
    });

    it('still jumps to the item that starts with a typed letter', async () => {
      emulateNativeFocusgroup();
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('s');

      expect(document.activeElement).toBe(getButton('Settings'));
    });
  });

  describe('opening and closing', () => {
    it('opens the menu when the trigger is clicked', async () => {
      await mount(MENU, 'artui-menu');

      await userEvent.click(getButton('Account'));

      expect(byId('account')).toHaveAttribute(POPOVER_OPEN);
    });

    it('marks an open trigger as expanded', async () => {
      await mount(MENU, 'artui-menu');

      await userEvent.click(getButton('Account'));

      expect(getButton('Account')).toHaveAttribute('aria-expanded', 'true');
    });

    it('keeps focus on the trigger when a click opens the menu', async () => {
      await mount(MENU, 'artui-menu');

      await userEvent.click(getButton('Account'));

      expect(document.activeElement).toBe(getButton('Account'));
    });

    it('focuses the trigger when a click that did not focus it opens the menu', async () => {
      await mount(`${MENU}<button>Outside</button>`, 'artui-menu');
      getButton('Outside').focus();

      getButton('Account').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      getButton('Account').click();

      expect(document.activeElement).toBe(getButton('Account'));
    });

    it('focuses the first item when Enter opens the menu', async () => {
      await mount(MENU, 'artui-menu');
      getButton('Account').focus();

      await userEvent.keyboard('{Enter}');

      expect(document.activeElement).toBe(getButton('Profile'));
    });

    it('focuses the first item when Space opens the menu', async () => {
      await mount(MENU, 'artui-menu');
      getButton('Account').focus();

      await userEvent.keyboard(' ');

      expect(document.activeElement).toBe(getButton('Profile'));
    });

    it('enters the menu on Enter after a click opened it and Escape closed it', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));
      await userEvent.keyboard('{Escape}');

      await userEvent.keyboard('{Enter}');

      expect(document.activeElement).toBe(getButton('Profile'));
    });

    it('places the menu below its trigger', async () => {
      await mount(MENU, 'artui-menu');

      await userEvent.click(getButton('Account'));

      expect(byId('account')).toHaveStyle({ top: '140px', left: '50px' });
    });

    it('tells the stylesheet how wide the trigger is', async () => {
      await mount(MENU, 'artui-menu');

      await userEvent.click(getButton('Account'));

      expect(byId('account').style.getPropertyValue('--artui-dropdown-trigger-width')).toBe('120px');
    });

    it('closes the menu on a second click on the trigger', async () => {
      await mount(MENU, 'artui-menu');

      await userEvent.click(getButton('Account'));
      await userEvent.click(getButton('Account'));

      expect(byId('account')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('closes a clicked-open menu on Escape', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      await userEvent.keyboard('{Escape}');

      expect(byId('account')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('opens the menu with ArrowDown on the trigger', async () => {
      await mount(MENU, 'artui-menu');
      getButton('Account').focus();

      await userEvent.keyboard('{ArrowDown}');

      expect(document.activeElement).toBe(getButton('Profile'));
    });

    it('opens the menu with ArrowUp on the trigger', async () => {
      await mount(MENU, 'artui-menu');
      getButton('Account').focus();

      await userEvent.keyboard('{ArrowUp}');

      expect(byId('account')).toHaveAttribute(POPOVER_OPEN);
    });

    it('moves into a clicked-open menu with ArrowDown on the trigger', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      await userEvent.keyboard('{ArrowDown}');

      expect(document.activeElement).toBe(getButton('Profile'));
    });

    it('closes when focus moves outside', async () => {
      await mount(`${MENU}<button>Outside</button>`, 'artui-menu');
      await userEvent.click(getButton('Account'));

      getButton('Outside').focus();

      expect(byId('account')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('closes when the window changes width', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      setViewport(1124, 768);
      window.dispatchEvent(new Event('resize'));

      expect(byId('account')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('stays open when only the height of the window changes', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      setViewport(1024, 868);
      window.dispatchEvent(new Event('resize'));

      expect(byId('account')).toHaveAttribute(POPOVER_OPEN);
    });

    it('stays open when the page scrolls', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      document.dispatchEvent(new Event('scroll'));

      expect(byId('account')).toHaveAttribute(POPOVER_OPEN);
    });

    it('follows its trigger when the page scrolls', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));
      setEveryBox({ top: 60 });

      document.dispatchEvent(new Event('scroll'));

      expect(byId('account')).toHaveStyle({ top: '100px' });
    });

    it('stays open while the scroll that focus started has not brought its trigger into view yet', async () => {
      setEveryBox({ top: 900 });
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      document.dispatchEvent(new Event('scroll'));

      expect(byId('account')).toHaveAttribute(POPOVER_OPEN);
    });

    it('closes when the page scrolls its trigger out of view', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));
      setEveryBox({ top: -100 });

      document.dispatchEvent(new Event('scroll'));

      expect(byId('account')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('stays open when the menu itself scrolls', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      byId('account').dispatchEvent(new Event('scroll'));

      expect(byId('account')).toHaveAttribute(POPOVER_OPEN);
    });
  });

  describe('staying inside the viewport', () => {
    it('opens the menu above its trigger when there is no room below', async () => {
      setViewport(1024, 720);
      await mount(MENU, 'artui-menu');
      setBox(getButton('Account'), { top: 600 });
      setBox(byId('account'), { height: 200 });

      await userEvent.click(getButton('Account'));

      expect(byId('account')).toHaveStyle({ top: '400px' });
    });

    it('keeps the menu below its trigger when there is less room above', async () => {
      setViewport(1024, 400);
      await mount(MENU, 'artui-menu');
      setBox(getButton('Account'), { top: 150 });
      setBox(byId('account'), { height: 300 });

      await userEvent.click(getButton('Account'));

      expect(byId('account')).toHaveStyle({ top: '190px' });
    });

    it('lets a menu that is too tall for the room below scroll', async () => {
      setViewport(1024, 400);
      await mount(MENU, 'artui-menu');
      setBox(getButton('Account'), { top: 150 });
      setBox(byId('account'), { height: 300 });

      await userEvent.click(getButton('Account'));

      expect(byId('account')).toHaveStyle({ maxHeight: '206px' });
    });

    it('keeps a menu that opens above below the top edge', async () => {
      setViewport(1024, 400);
      await mount(MENU, 'artui-menu');
      setBox(getButton('Account'), { top: 250 });
      setBox(byId('account'), { height: 300 });

      await userEvent.click(getButton('Account'));

      expect(byId('account')).toHaveStyle({ top: '4px' });
    });

    it('lets a menu that is too tall for the room above scroll', async () => {
      setViewport(1024, 400);
      await mount(MENU, 'artui-menu');
      setBox(getButton('Account'), { top: 250 });
      setBox(byId('account'), { height: 300 });

      await userEvent.click(getButton('Account'));

      expect(byId('account')).toHaveStyle({ maxHeight: '246px' });
    });

    it('lifts the height limit when the window gets tall enough for the menu', async () => {
      setViewport(1024, 400);
      await mount(MENU, 'artui-menu');
      setBox(getButton('Account'), { top: 150 });
      setBox(byId('account'), { height: 300 });
      await userEvent.click(getButton('Account'));

      setViewport(1024, 800);
      window.dispatchEvent(new Event('resize'));

      expect(byId('account').style.maxHeight).toBe('');
    });

    it('lifts the height limit once the menu fits again', async () => {
      setViewport(1024, 400);
      await mount(MENU, 'artui-menu');
      setBox(byId('account'), { height: 300 });
      setBox(getButton('Account'), { top: 150 });
      await userEvent.click(getButton('Account'));
      setBox(getButton('Account'), { top: 20 });

      document.dispatchEvent(new Event('scroll'));

      expect(byId('account').style.maxHeight).toBe('');
    });

    it('keeps the scroll position of a menu with a height limit when the page scrolls', async () => {
      setViewport(1024, 400);
      await mount(MENU, 'artui-menu');
      setBox(getButton('Account'), { top: 150 });
      emulateScrollClamping(byId('account'), { height: 300 });
      await userEvent.click(getButton('Account'));
      byId('account').scrollTop = 80;

      document.dispatchEvent(new Event('scroll'));

      expect(byId('account').scrollTop).toBe(80);
    });

    it('lines the menu up with the end of its trigger when there is no room on the right', async () => {
      setViewport(400, 768);
      await mount(MENU, 'artui-menu');
      setBox(getButton('Account'), { left: 330, width: 60 });
      setBox(byId('account'), { width: 160 });

      await userEvent.click(getButton('Account'));

      expect(byId('account')).toHaveStyle({ left: '230px' });
    });

    it('keeps a menu wider than the room on both sides inside the left edge', async () => {
      setViewport(200, 768);
      await mount(MENU, 'artui-menu');
      setBox(getButton('Account'), { left: 20, width: 60 });
      setBox(byId('account'), { width: 190 });

      await userEvent.click(getButton('Account'));

      expect(byId('account')).toHaveStyle({ left: '4px' });
    });

    it('moves an open submenu along when the page scrolls', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));
      await userEvent.click(getButton('Theme'));
      setEveryBox({ top: 60 });

      document.dispatchEvent(new Event('scroll'));

      expect(byId('theme')).toHaveStyle({ top: '56px' });
    });
  });

  describe('the open attribute', () => {
    it('opens the menu', async () => {
      await mount(MENU.replace('<artui-menu>', '<artui-menu open>'), 'artui-menu');

      expect(byId('account')).toHaveAttribute(POPOVER_OPEN);
    });

    it('focuses the first item of the menu it opens', async () => {
      await mount(MENU.replace('<artui-menu>', '<artui-menu open>'), 'artui-menu');

      expect(document.activeElement).toBe(getButton('Profile'));
    });

    it('closes the menu when it turns "false"', async () => {
      const host = await mount(MENU.replace('<artui-menu>', '<artui-menu open>'), 'artui-menu');

      host.setAttribute('open', 'false');
      await flush();

      expect(byId('account')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('reports a change the user makes', async () => {
      const host = await mount(MENU, 'artui-menu');
      const changes: boolean[] = [];
      host.addEventListener('artui-open-change', (event) => {
        changes.push((event as CustomEvent<{ open: boolean }>).detail.open);
      });

      await userEvent.click(getButton('Account'));

      expect(changes).toEqual([true]);
    });

    it('does not report a change the attribute asked for', async () => {
      const host = await mount(MENU, 'artui-menu');
      const changes: boolean[] = [];
      host.addEventListener('artui-open-change', (event) => {
        changes.push((event as CustomEvent<{ open: boolean }>).detail.open);
      });

      host.setAttribute('open', 'true');
      await flush();

      expect(changes).toEqual([]);
    });

    it('reports a user closing a menu the attribute holds open', async () => {
      const host = await mount(MENU.replace('<artui-menu>', '<artui-menu open>'), 'artui-menu');
      const changes: boolean[] = [];
      host.addEventListener('artui-open-change', (event) => {
        changes.push((event as CustomEvent<{ open: boolean }>).detail.open);
      });

      await userEvent.keyboard('{Escape}');

      expect(changes).toEqual([false]);
    });

    it('keeps focus on the trigger when it follows a click open', async () => {
      const host = await mount(MENU, 'artui-menu');
      host.addEventListener('artui-open-change', () => host.setAttribute('open', 'true'));

      await userEvent.click(getButton('Account'));
      await flush();

      expect(document.activeElement).toBe(getButton('Account'));
    });
  });

  describe('keyboard inside a menu', () => {
    it('moves to the next item with ArrowDown', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{ArrowDown}');

      expect(document.activeElement).toBe(getButton('Settings'));
    });

    it('skips disabled items', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{ArrowDown}{ArrowDown}');

      expect(document.activeElement).toBe(getButton('Theme'));
    });

    it('wraps from the first item to the last with ArrowUp', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{ArrowUp}');

      expect(document.activeElement).toBe(getButton('Theme'));
    });

    it('moves to the last item with End', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{End}');

      expect(document.activeElement).toBe(getButton('Theme'));
    });

    it('moves to the first item with Home', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{End}{Home}');

      expect(document.activeElement).toBe(getButton('Profile'));
    });

    it('jumps to the next item that starts with a typed letter', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('t');

      expect(document.activeElement).toBe(getButton('Theme'));
    });

    it('closes the menu on Escape', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{Escape}');

      expect(byId('account')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('returns focus to the trigger on Escape', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{Escape}');

      expect(document.activeElement).toBe(getButton('Account'));
    });

    it('moves past the menu on Tab', async () => {
      await mount(`${MENU}<button>After</button>`, 'artui-menu');
      await openWithKeyboard();

      await userEvent.tab();

      expect(document.activeElement).toBe(getButton('After'));
    });

    it('closes the menu on Tab', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.tab();

      expect(byId('account')).not.toHaveAttribute(POPOVER_OPEN);
    });
  });

  describe('activating an item', () => {
    it('closes the menu', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      await userEvent.click(getButton('Settings'));

      expect(byId('account')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('returns focus to the trigger', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{Enter}');

      expect(document.activeElement).toBe(getButton('Account'));
    });

    it('keeps the menu open when a disabled item is clicked', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      await userEvent.click(getButton('Billing'));

      expect(byId('account')).toHaveAttribute(POPOVER_OPEN);
    });

    it('stops the click of a disabled item before it reaches the item', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));
      let isActivated = false;
      getButton('Billing').addEventListener('click', () => {
        isActivated = true;
      });

      await userEvent.click(getButton('Billing'));

      expect(isActivated).toBe(false);
    });
  });

  describe('submenus', () => {
    it('previews the submenu when its trigger gets focus', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{ArrowUp}');

      expect(byId('theme')).toHaveAttribute(POPOVER_OPEN);
    });

    it('keeps focus on the submenu trigger during the preview', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{ArrowUp}');

      expect(document.activeElement).toBe(getButton('Theme'));
    });

    it('marks a previewed submenu trigger as expanded', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{ArrowUp}');

      expect(getButton('Theme')).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes the preview when focus moves to another item', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();

      await userEvent.keyboard('{ArrowUp}{ArrowUp}');

      expect(byId('theme')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('keeps the preview when focus leaves the page', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();
      await userEvent.keyboard('{ArrowUp}');

      getButton('Theme').blur();

      expect(byId('theme')).toHaveAttribute(POPOVER_OPEN);
    });

    it('does not preview a submenu when the window gives its trigger focus back', async () => {
      await mount(MENU, 'artui-menu');
      await enterSubmenu();
      await userEvent.keyboard('{Escape}');
      getButton('Theme').blur();
      window.dispatchEvent(new Event('blur'));
      window.dispatchEvent(new Event('focus'));

      getButton('Theme').focus();

      expect(byId('theme')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('does not preview the submenu of a disabled trigger', async () => {
      await mount(
        withMenuItems(
          '<button>Profile</button><button commandfor="sub" command="toggle-popover" aria-disabled="true">Theme</button><div id="sub" popover><div focusgroup="menu nomemory"><button>Light</button></div></div>',
        ),
        'artui-menu',
      );

      getButton('Theme').focus();

      expect(byId('sub')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('closes a previewed submenu on Enter', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();
      await userEvent.keyboard('{ArrowUp}');

      await userEvent.keyboard('{Enter}');

      expect(byId('theme')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('keeps focus on the submenu trigger on Enter', async () => {
      await mount(MENU, 'artui-menu');
      await openWithKeyboard();
      await userEvent.keyboard('{ArrowUp}');

      await userEvent.keyboard('{Enter}');

      expect(document.activeElement).toBe(getButton('Theme'));
    });

    it('opens a closed submenu with Enter and focuses its first item', async () => {
      await mount(MENU, 'artui-menu');
      await enterSubmenu();
      await userEvent.keyboard('{Escape}');

      await userEvent.keyboard('{Enter}');

      expect(document.activeElement).toBe(getButton('Light'));
    });

    it('opens a closed submenu with ArrowRight', async () => {
      await mount(MENU, 'artui-menu');
      await enterSubmenu();
      await userEvent.keyboard('{Escape}');

      await userEvent.keyboard('{ArrowRight}');

      expect(byId('theme')).toHaveAttribute(POPOVER_OPEN);
    });

    it('focuses the first submenu item on ArrowRight', async () => {
      await mount(MENU, 'artui-menu');

      await enterSubmenu();

      expect(document.activeElement).toBe(getButton('Light'));
    });

    it('opens a submenu when its trigger is clicked', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      await userEvent.click(getButton('Theme'));

      expect(byId('theme')).toHaveAttribute(POPOVER_OPEN);
    });

    it('keeps focus on the submenu trigger when a click opens the submenu', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      await userEvent.click(getButton('Theme'));

      expect(document.activeElement).toBe(getButton('Theme'));
    });

    it('moves within the submenu, not the parent menu', async () => {
      await mount(MENU, 'artui-menu');
      await enterSubmenu();

      await userEvent.keyboard('{ArrowDown}');

      expect(document.activeElement).toBe(getButton('Dark'));
    });

    it('places the submenu beside its trigger', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      await userEvent.click(getButton('Theme'));

      expect(byId('theme')).toHaveStyle({ top: '96px', left: '174px' });
    });

    it('reads the submenu offset from the menu, so a section of the page can set it', async () => {
      await mount(MENU, 'artui-menu');
      document.querySelector<HTMLElement>('artui-menu')!.style.setProperty('--artui-dropdown-sub-offset', '10px');
      await userEvent.click(getButton('Account'));

      await userEvent.click(getButton('Theme'));

      expect(byId('theme')).toHaveStyle({ left: '180px' });
    });

    it('reads the menu padding from the menu, so a section of the page can set it', async () => {
      await mount(MENU, 'artui-menu');
      document.querySelector<HTMLElement>('artui-menu')!.style.setProperty('--artui-dropdown-content-padding', '8px');
      await userEvent.click(getButton('Account'));

      await userEvent.click(getButton('Theme'));

      expect(byId('theme')).toHaveStyle({ top: '92px' });
    });

    it('takes a submenu offset of zero as zero', async () => {
      await mount(MENU, 'artui-menu');
      document.querySelector<HTMLElement>('artui-menu')!.style.setProperty('--artui-dropdown-sub-offset', '0px');
      await userEvent.click(getButton('Account'));

      await userEvent.click(getButton('Theme'));

      expect(byId('theme')).toHaveStyle({ left: '170px' });
    });

    it('flips the submenu to the left when the right side has no room', async () => {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 300 });
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));

      await userEvent.click(getButton('Theme'));

      expect(byId('theme')).toHaveStyle({ left: '4px' });
    });

    it('closes only the submenu on ArrowLeft', async () => {
      await mount(MENU, 'artui-menu');
      await enterSubmenu();

      await userEvent.keyboard('{ArrowLeft}');

      expect(byId('theme')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('keeps the parent menu open on ArrowLeft', async () => {
      await mount(MENU, 'artui-menu');
      await enterSubmenu();

      await userEvent.keyboard('{ArrowLeft}');

      expect(byId('account')).toHaveAttribute(POPOVER_OPEN);
    });

    it('returns focus to the submenu trigger on ArrowLeft', async () => {
      await mount(MENU, 'artui-menu');
      await enterSubmenu();

      await userEvent.keyboard('{ArrowLeft}');

      expect(document.activeElement).toBe(getButton('Theme'));
    });

    it('closes only the submenu on Escape', async () => {
      await mount(MENU, 'artui-menu');
      await enterSubmenu();

      await userEvent.keyboard('{Escape}');

      expect(byId('theme')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('keeps the parent menu open on Escape in the submenu', async () => {
      await mount(MENU, 'artui-menu');
      await enterSubmenu();

      await userEvent.keyboard('{Escape}');

      expect(byId('account')).toHaveAttribute(POPOVER_OPEN);
    });

    it('returns focus to the submenu trigger on Escape', async () => {
      await mount(MENU, 'artui-menu');
      await enterSubmenu();

      await userEvent.keyboard('{Escape}');

      expect(document.activeElement).toBe(getButton('Theme'));
    });

    it('closes the submenu when one of its items is activated', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));
      await userEvent.click(getButton('Theme'));

      await userEvent.click(getButton('Dark'));

      expect(byId('theme')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('closes the parent menu when a submenu item is activated', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));
      await userEvent.click(getButton('Theme'));

      await userEvent.click(getButton('Dark'));

      expect(byId('account')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('marks a closed submenu trigger as collapsed again', async () => {
      await mount(MENU, 'artui-menu');
      await userEvent.click(getButton('Account'));
      await userEvent.click(getButton('Theme'));

      await userEvent.click(getButton('Dark'));

      expect(getButton('Theme')).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('misuse in development', () => {
    it('accepts a complete menu', async () => {
      const host = await mount(MENU, 'artui-menu');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without a trigger', async () => {
      const host = await mount(
        '<artui-menu><div id="m" popover><div focusgroup="menu nomemory"><button>Profile</button></div></div></artui-menu>',
        'artui-menu',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'It needs a trigger: a <button commandfor="menu-id" command="toggle-popover"> before the menu it opens.',
      );
    });

    it('reports a trigger that still uses popovertarget', async () => {
      const host = await mount(
        '<artui-menu><button popovertarget="m">Account</button><div id="m" popover><div focusgroup="menu nomemory"><button>Profile</button></div></div></artui-menu>',
        'artui-menu',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'It needs a trigger: a <button commandfor="menu-id" command="toggle-popover"> before the menu it opens.',
      );
    });

    it('reports a host with two triggers', async () => {
      const host = await mount(
        '<artui-menu><button commandfor="a" command="toggle-popover">One</button><div id="a" popover><div focusgroup="menu nomemory"><button>Profile</button></div></div><button commandfor="b" command="toggle-popover">Two</button><div id="b" popover><div focusgroup="menu nomemory"><button>Help</button></div></div></artui-menu>',
        'artui-menu',
      );

      expect(host).toHaveAttribute(ERROR, 'It has more than one trigger. Give each menu its own <artui-menu>.');
    });

    it('reports a commandfor that resolves to nothing', async () => {
      const host = await mount(
        '<artui-menu><button commandfor="missing" command="toggle-popover">Account</button></artui-menu>',
        'artui-menu',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'commandfor="missing" does not point at a popover inside this <artui-menu>. Give the menu id="missing" and the popover attribute.',
      );
    });

    it('reports a wrong commandfor on the trigger of a menu with a submenu', async () => {
      const host = await mount(MENU.replace('commandfor="account"', 'commandfor="acount"'), 'artui-menu');

      expect(host).toHaveAttribute(
        ERROR,
        'commandfor="acount" does not point at a popover inside this <artui-menu>. Give the menu id="acount" and the popover attribute.',
      );
    });

    it('reports a trigger without command="toggle-popover"', async () => {
      const host = await mount(MENU.replace('command="toggle-popover">Account', '>Account'), 'artui-menu');

      expect(host).toHaveAttribute(
        ERROR,
        'The trigger with commandfor="account" needs command="toggle-popover", so it opens and closes the menu.',
      );
    });

    it('reports a submenu trigger with another command', async () => {
      const host = await mount(MENU.replace('command="toggle-popover">Theme', 'command="show-popover">Theme'), 'artui-menu');

      expect(host).toHaveAttribute(
        ERROR,
        'A submenu trigger with commandfor="theme" needs command="toggle-popover", so it opens and closes the menu.',
      );
    });

    it('reports a menu that does not come right after its trigger', async () => {
      const host = await mount(
        withMenuItems(
          '<button commandfor="sub" command="toggle-popover">Theme</button><button>Profile</button><div id="sub" popover><div focusgroup="menu nomemory"><button>Light</button></div></div>',
        ),
        'artui-menu',
      );

      expect(host).toHaveAttribute(ERROR, 'Move the popover id="sub" to right after the button that opens it.');
    });

    it('reports a trigger without an accessible name', async () => {
      const host = await mount(withMenuItems('<button>Profile</button>').replace('>Account<', '><'), 'artui-menu');

      expect(host).toHaveAttribute(
        ERROR,
        'The trigger has no accessible name. Add text, aria-label or aria-labelledby.',
      );
    });

    it('reports a trigger named by a placeholder', async () => {
      const host = await mount(
        withMenuItems('<button>Profile</button>').replace('>Account<', ' aria-label="icon"><'),
        'artui-menu',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'The trigger is named "icon" by its aria-label, which says nothing. Write a name that says what it is for.',
      );
    });

    it('reports a trigger with both text and aria-label', async () => {
      const host = await mount(
        withMenuItems('<button>Profile</button>').replace('>Account<', ' aria-label="User menu">Account<'),
        'artui-menu',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'The trigger has both text and aria-label. Keep one: aria-label replaces the visible text for screen readers.',
      );
    });

    it('reports a submenu trigger without an accessible name', async () => {
      const host = await mount(
        withMenuItems(
          '<button commandfor="sub" command="toggle-popover"></button><div id="sub" popover><div focusgroup="menu nomemory"><button>Light</button></div></div>',
        ),
        'artui-menu',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'A submenu trigger has no accessible name. Add text, aria-label or aria-labelledby.',
      );
    });

    it('reports a menu popover without a focusgroup', async () => {
      const host = await mount(withPopover('<div id="m" popover><button>Profile</button></div>'), 'artui-menu');

      expect(host).toHaveAttribute(
        ERROR,
        'A menu needs a <div focusgroup="menu nomemory"> directly inside its popover, around the items.',
      );
    });

    it('reports a menu without items', async () => {
      const host = await mount(withMenuItems(''), 'artui-menu');

      expect(host).toHaveAttribute(
        ERROR,
        'A menu has no items. Put <button> elements directly inside its <div focusgroup="menu nomemory">.',
      );
    });

    it('reports an item that is not a button', async () => {
      const host = await mount(withMenuItems('<div role="menuitem">Profile</div>'), 'artui-menu');

      expect(host).toHaveAttribute(
        ERROR,
        'Menu items must be <button> elements, so Enter and Space activate them. Replace the <div>.',
      );
    });

    it('reports a popover that no trigger opens', async () => {
      const host = await mount(
        withMenuItems(
          '<button>Profile</button><div id="sub" popover><div focusgroup="menu nomemory"><button>Light</button></div></div>',
        ),
        'artui-menu',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'A popover has no trigger, so it can never open. Put a <button commandfor="its-id" command="toggle-popover"> right before it.',
      );
    });

    it('logs the WCAG criterion', async () => {
      await mount(withMenuItems(''), 'artui-menu');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-menu> [WCAG 1.3.1]: A menu has no items. Put <button> elements directly inside its <div focusgroup="menu nomemory">.',
      );
    });

    it('clears the report once items arrive', async () => {
      const host = await mount(withMenuItems(''), 'artui-menu');

      getGroup('m').innerHTML = '<button>Profile</button>';
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('context menu', () => {
    const CONTEXT_MENU = `
      <artui-menu>
        <div data-artui-context-trigger>
          <button>report.pdf</button>
        </div>
        <div id="file-menu" popover>
          <div focusgroup="menu nomemory" aria-label="File actions">
            <button>Rename</button>
            <button>Delete</button>
          </div>
        </div>
      </artui-menu>
      <button>Outside</button>`;

    // As on Windows: the event comes after the release, with the pointer's position.
    function rightClickAt(target: Element, clientX: number, clientY: number, shiftKey = false): MouseEvent {
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX, clientY, shiftKey });
      target.dispatchEvent(event);
      return event;
    }

    // As on macOS: the event comes while the button is still down.
    function pressRight(target: Element): void {
      target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 2 }));
      rightClickAt(target, 300, 200);
    }

    function releasePointer(target: Element): void {
      target.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 2 }));
    }

    // The context-menu key on the focused element: a keydown, then the event.
    async function pressContextKey(target: HTMLElement, shiftKey = false): Promise<void> {
      target.focus();
      await userEvent.keyboard(shiftKey ? '{Shift>}{F10}{/Shift}' : '{ContextMenu}');
      rightClickAt(target, 0, 0, shiftKey);
    }

    function withContextArea(area: string, menuGroup = '<div focusgroup="menu nomemory" aria-label="Actions"><button>Rename</button></div>'): string {
      return `<artui-menu>${area}<div id="m" popover>${menuGroup}</div></artui-menu>`;
    }

    it('opens the menu on a right click in the area', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');

      rightClickAt(getButton('report.pdf'), 300, 200);

      expect(byId('file-menu')).toHaveAttribute(POPOVER_OPEN);
    });

    it('stops the browser menu in the area', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');

      const event = rightClickAt(getButton('report.pdf'), 300, 200);

      expect(event.defaultPrevented).toBe(true);
    });

    it('keeps the browser menu on Shift with a right click', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');

      const event = rightClickAt(getButton('report.pdf'), 300, 200, true);

      expect(event.defaultPrevented).toBe(false);
    });

    it('opens no menu on Shift with a right click', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');

      rightClickAt(getButton('report.pdf'), 300, 200, true);

      expect(byId('file-menu')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('keeps the browser menu inside the open menu', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      rightClickAt(getButton('report.pdf'), 300, 200);

      const event = rightClickAt(getButton('Rename'), 310, 210);

      expect(event.defaultPrevented).toBe(false);
    });

    it('places the menu at the pointer', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');

      rightClickAt(getButton('report.pdf'), 300, 200);

      expect(byId('file-menu')).toHaveStyle({ top: '200px', left: '300px' });
    });

    it('opens above the pointer when there is no room below', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      setBox(byId('file-menu'), { height: 200 });

      rightClickAt(getButton('report.pdf'), 300, 700);

      expect(byId('file-menu')).toHaveStyle({ top: '500px' });
    });

    it('does not widen the menu to the element it opens at', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');

      rightClickAt(getButton('report.pdf'), 300, 200);

      expect(byId('file-menu').style.getPropertyValue('--artui-dropdown-trigger-width')).toBe('0px');
    });

    it('waits while the button is still down', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');

      pressRight(getButton('report.pdf'));

      expect(byId('file-menu')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('opens when the button comes up', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      pressRight(getButton('report.pdf'));

      releasePointer(getButton('report.pdf'));

      expect(byId('file-menu')).toHaveAttribute(POPOVER_OPEN);
    });

    it('opens at the point of the press when the button comes up', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      pressRight(getButton('report.pdf'));

      releasePointer(getButton('report.pdf'));

      expect(byId('file-menu')).toHaveStyle({ top: '200px', left: '300px' });
    });

    it('focuses the first item', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');

      rightClickAt(getButton('report.pdf'), 300, 200);

      expect(document.activeElement).toBe(getButton('Rename'));
    });

    it('moves an open menu to the next right click', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      rightClickAt(getButton('report.pdf'), 300, 200);

      rightClickAt(getButton('report.pdf'), 500, 100);

      expect(byId('file-menu')).toHaveStyle({ top: '100px', left: '500px' });
    });

    it('opens below the focused element from the keyboard', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      setBox(getButton('report.pdf'), { top: 300, left: 20, height: 30 });

      await pressContextKey(getButton('report.pdf'));

      expect(byId('file-menu')).toHaveStyle({ top: '330px', left: '20px' });
    });

    it('opens from Shift+F10', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');

      await pressContextKey(getButton('report.pdf'), true);

      expect(byId('file-menu')).toHaveAttribute(POPOVER_OPEN);
    });

    it('returns focus to the element that had it on Escape', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      await pressContextKey(getButton('report.pdf'));

      await userEvent.keyboard('{Escape}');

      expect(document.activeElement).toBe(getButton('report.pdf'));
    });

    // WebKit, and every browser on a press beside a button, blur the focused
    // element before `contextmenu` arrives.
    it('returns focus to the element that had it before a press that blurred it', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      const file = getButton('report.pdf');
      file.focus();
      file.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 2 }));
      file.blur();
      rightClickAt(file, 300, 200);
      releasePointer(file);

      await userEvent.keyboard('{Escape}');

      expect(document.activeElement).toBe(getButton('report.pdf'));
    });

    it('closes on Escape', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      await pressContextKey(getButton('report.pdf'));

      await userEvent.keyboard('{Escape}');

      expect(byId('file-menu')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('returns focus to the element that had it when an item is activated', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      await pressContextKey(getButton('report.pdf'));

      await userEvent.keyboard('{Enter}');

      expect(document.activeElement).toBe(getButton('report.pdf'));
    });

    it('closes when an item is activated', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      rightClickAt(getButton('report.pdf'), 300, 200);

      await userEvent.click(getButton('Delete'));

      expect(byId('file-menu')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('moves between items with the arrow keys', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      rightClickAt(getButton('report.pdf'), 300, 200);

      await userEvent.keyboard('{ArrowDown}');

      expect(document.activeElement).toBe(getButton('Delete'));
    });

    it('closes when the page scrolls', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      rightClickAt(getButton('report.pdf'), 300, 200);

      document.dispatchEvent(new Event('scroll'));

      expect(byId('file-menu')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('closes when focus moves outside', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');
      rightClickAt(getButton('report.pdf'), 300, 200);

      getButton('Outside').focus();

      expect(byId('file-menu')).not.toHaveAttribute(POPOVER_OPEN);
    });

    it('reports a change the user makes', async () => {
      const host = await mount(CONTEXT_MENU, 'artui-menu');
      const changes: boolean[] = [];
      host.addEventListener('artui-open-change', (event) => {
        changes.push((event as CustomEvent<{ open: boolean }>).detail.open);
      });

      rightClickAt(getButton('report.pdf'), 300, 200);

      expect(changes).toEqual([true]);
    });

    it('opens at the corner of the area from the open attribute', async () => {
      await mount(CONTEXT_MENU.replace('<artui-menu>', '<artui-menu open>'), 'artui-menu');

      expect(byId('file-menu')).toHaveStyle({ top: '100px', left: '50px' });
    });

    it('keeps the name the author gave the menu', async () => {
      await mount(CONTEXT_MENU, 'artui-menu');

      expect(getGroup('file-menu')).not.toHaveAttribute('aria-labelledby');
    });

    it('hides a separator from assistive technology', async () => {
      await mount(
        withContextArea(
          '<div data-artui-context-trigger><button>a</button></div>',
          '<div focusgroup="menu nomemory" aria-label="Actions"><button>Rename</button><hr><button>Delete</button></div>',
        ),
        'artui-menu',
      );

      expect(document.querySelector('hr')).toHaveAttribute('aria-hidden', 'true');
    });

    it('leaves a menu button inside the area to its own menu', async () => {
      await mount(
        withContextArea(
          '<div data-artui-context-trigger><artui-menu><button commandfor="row" command="toggle-popover">More</button><div id="row" popover><div focusgroup="menu nomemory"><button>Open</button></div></div></artui-menu></div>',
        ),
        'artui-menu',
      );

      rightClickAt(getButton('More'), 300, 200);

      expect(byId('m')).toHaveAttribute(POPOVER_OPEN);
    });

    it('accepts a complete context menu', async () => {
      const host = await mount(CONTEXT_MENU, 'artui-menu');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a menu button inside the area', async () => {
      const host = await mount(
        withContextArea(
          '<div data-artui-context-trigger><artui-menu><button commandfor="row" command="toggle-popover">More</button><div id="row" popover><div focusgroup="menu nomemory"><button>Open</button></div></div></artui-menu></div>',
        ),
        'artui-menu',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports both a trigger button and an area', async () => {
      const host = await mount(
        '<artui-menu><div data-artui-context-trigger><button>a</button></div><button commandfor="m" command="toggle-popover">Account</button><div id="m" popover><div focusgroup="menu nomemory"><button>Profile</button></div></div></artui-menu>',
        'artui-menu',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'It has both a trigger button and a [data-artui-context-trigger] area. Give the context menu its own <artui-menu>.',
      );
    });

    it('reports two areas', async () => {
      const host = await mount(
        withContextArea('<div data-artui-context-trigger><button>a</button></div><div data-artui-context-trigger><button>b</button></div>'),
        'artui-menu',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'It has more than one [data-artui-context-trigger] area. Give each context menu its own <artui-menu>.',
      );
    });

    it('reports an area without its popover right after it', async () => {
      const host = await mount(
        '<artui-menu><div data-artui-context-trigger><button>a</button></div><p>Files</p><div id="m" popover><div focusgroup="menu nomemory" aria-label="Actions"><button>Rename</button></div></div></artui-menu>',
        'artui-menu',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'Put the context menu popover right after the [data-artui-context-trigger] area that opens it.',
      );
    });

    it('reports an area nothing in which can take focus', async () => {
      const host = await mount(withContextArea('<div data-artui-context-trigger><p>report.pdf</p></div>'), 'artui-menu');

      expect(host).toHaveAttribute(
        ERROR,
        'Nothing in the [data-artui-context-trigger] area can take focus, so keyboard users cannot open its menu. Put the buttons, links or fields it acts on inside it.',
      );
    });

    it('accepts an area that takes focus itself', async () => {
      const host = await mount(
        withContextArea('<div data-artui-context-trigger tabindex="0" role="application"><canvas></canvas></div>'),
        'artui-menu',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a context menu without a name', async () => {
      const host = await mount(
        withContextArea('<div data-artui-context-trigger><button>a</button></div>', '<div focusgroup="menu nomemory"><button>Rename</button></div>'),
        'artui-menu',
      );

      expect(host).toHaveAttribute(ERROR, 'The context menu has no accessible name. Add aria-label or aria-labelledby.');
    });
  });

  describe('registration', () => {
    it('can be loaded a second time without throwing', async () => {
      vi.resetModules();

      await expect(import('../../components/dropdown-menu/dropdown-menu-element')).resolves.toBeDefined();
    });
  });
});
