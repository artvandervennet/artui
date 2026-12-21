import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import DropdownMenu from '../../../components/dropdown-menu/vue/dropdown-menu.vue';
import DropdownMenuBar from '../../../components/dropdown-menu/vue/dropdown-menu-bar.vue';
import DropdownMenuContextTrigger from '../../../components/dropdown-menu/vue/dropdown-menu-context-trigger.vue';
import DropdownMenuContent from '../../../components/dropdown-menu/vue/dropdown-menu-content.vue';
import DropdownMenuItem from '../../../components/dropdown-menu/vue/dropdown-menu-item.vue';
import DropdownMenuSeparator from '../../../components/dropdown-menu/vue/dropdown-menu-separator.vue';
import DropdownMenuSub from '../../../components/dropdown-menu/vue/dropdown-menu-sub.vue';
import DropdownMenuSubContent from '../../../components/dropdown-menu/vue/dropdown-menu-sub-content.vue';
import DropdownMenuSubTrigger from '../../../components/dropdown-menu/vue/dropdown-menu-sub-trigger.vue';
import DropdownMenuTrigger from '../../../components/dropdown-menu/vue/dropdown-menu-trigger.vue';
import { flush } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import type { VNode } from 'vue';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const noop = (): void => {};

// jsdom lays nothing out; the element places its menus from this rect.
const TRIGGER_RECT = { top: 100, left: 50, width: 120, height: 40, bottom: 140, right: 170 } as DOMRect;

interface BasicMenuOptions {
  onSelect?: () => void;
  open?: boolean;
  onUpdateOpen?: (open: boolean) => void;
}

function basicMenu({ onSelect = noop, open, onUpdateOpen }: BasicMenuOptions = {}): VNode {
  return h(DropdownMenu, { open, 'onUpdate:open': onUpdateOpen }, () => [
    h(DropdownMenuTrigger, null, () => 'Open menu'),
    h(DropdownMenuContent, null, () => [
      h(DropdownMenuItem, { onSelect }, () => 'Profile'),
      h(DropdownMenuItem, { onSelect: noop }, () => 'Settings'),
      h(DropdownMenuSeparator),
      h(DropdownMenuItem, { onSelect: noop, disabled: true }, () => 'Disabled item'),
    ]),
  ]);
}

function menuWithSub(): VNode {
  return h(DropdownMenu, null, () => [
    h(DropdownMenuTrigger, null, () => 'Open menu'),
    h(DropdownMenuContent, null, () => [
      h(DropdownMenuItem, { onSelect: noop }, () => 'Profile'),
      h(DropdownMenuSub, null, () => [
        h(DropdownMenuSubTrigger, null, () => 'Preferences'),
        h(DropdownMenuSubContent, null, () => [
          h(DropdownMenuItem, { onSelect: noop }, () => 'Light theme'),
          h(DropdownMenuItem, { onSelect: noop }, () => 'Dark theme'),
        ]),
      ]),
    ]),
  ]);
}

// Every part once, for the server HTML and hydration.
function everyPart(open?: boolean): VNode {
  return h(DropdownMenu, { open }, () => [
    h(DropdownMenuTrigger, null, () => 'Open menu'),
    h(DropdownMenuContent, null, () => [
      h(DropdownMenuItem, { onSelect: noop }, () => 'Profile'),
      h(DropdownMenuSeparator),
      h(DropdownMenuItem, { onSelect: noop, disabled: true }, () => 'Disabled item'),
      h(DropdownMenuSub, null, () => [
        h(DropdownMenuSubTrigger, null, () => 'Preferences'),
        h(DropdownMenuSubContent, null, () => [h(DropdownMenuItem, { onSelect: noop }, () => 'Light theme')]),
      ]),
    ]),
  ]);
}

function contextMenu(onRename: () => void = noop): VNode {
  return h(DropdownMenu, null, () => [
    h(DropdownMenuContextTrigger, { menuLabel: 'File actions' }, () => [h('button', { type: 'button' }, 'report.pdf')]),
    h(DropdownMenuContent, null, () => [
      h(DropdownMenuItem, { onSelect: onRename }, () => 'Rename'),
      h(DropdownMenuItem, { onSelect: noop }, () => 'Delete'),
    ]),
  ]);
}

function documentBar(onUndo: () => void = noop): VNode {
  return h(DropdownMenuBar, { 'aria-label': 'Document' }, () => [
    h(DropdownMenu, null, () => [
      h(DropdownMenuTrigger, null, () => 'File'),
      h(DropdownMenuContent, null, () => [h(DropdownMenuItem, { onSelect: noop }, () => 'New')]),
    ]),
    h(DropdownMenu, null, () => [
      h(DropdownMenuTrigger, null, () => 'Edit'),
      h(DropdownMenuContent, null, () => [
        h(DropdownMenuItem, { onSelect: onUndo }, () => 'Undo'),
        h(DropdownMenuItem, { onSelect: noop }, () => 'Redo'),
      ]),
    ]),
  ]);
}

function rightClick(target: Element): void {
  target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 200 }));
}

// Enter on the focused trigger. A click is a pointer open, which leaves focus
// on the trigger; a keyboard open moves focus into the menu.
async function openWithKeyboard(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  screen.getByRole('button', { name: 'Open menu' }).focus();
  await user.keyboard('{Enter}');
}

// The popover around the focusgroup that has the menu role.
function getMenuPopovers(): HTMLElement[] {
  return screen.getAllByRole('menu').map((menu) => menu.closest('[popover]') as HTMLElement);
}

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

// The same string as dropdown-menu.vue.server.test.ts, which renders the SSR build.
const SERVER_HTML =
  '<artui-menu><!--[-->' +
  '<button type="button" id="v-0-trigger" commandfor="v-0-menu" command="toggle-popover" aria-haspopup="menu" aria-expanded="false" aria-controls="v-0-menu" class="artui-dropdown-trigger"><!--[-->Open menu<!--]--></button>' +
  '<div id="v-0-menu" popover="auto" class="artui-dropdown-content"><div focusgroup="menu nomemory" aria-labelledby="v-0-trigger"><!--[-->' +
  '<button type="button" class="artui-dropdown-item"><!--[-->Profile<!--]--></button>' +
  '<hr aria-hidden="true" class="artui-dropdown-separator">' +
  '<button type="button" aria-disabled="true" class="artui-dropdown-item"><!--[-->Disabled item<!--]--></button>' +
  '<!--[-->' +
  '<button type="button" id="v-1-sub-trigger" commandfor="v-1-sub-menu" command="toggle-popover" aria-haspopup="menu" aria-expanded="false" aria-controls="v-1-sub-menu" class="artui-dropdown-item artui-dropdown-subtrigger"><!--[-->Preferences<!--]--></button>' +
  '<div id="v-1-sub-menu" popover="auto" class="artui-dropdown-content"><div focusgroup="menu nomemory" aria-labelledby="v-1-sub-trigger"><!--[-->' +
  '<button type="button" class="artui-dropdown-item"><!--[-->Light theme<!--]--></button>' +
  '<!--]--></div></div>' +
  '<!--]-->' +
  '<!--]--></div></div>' +
  '<!--]--></artui-menu>';

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

describe('DropdownMenu (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(TRIGGER_RECT);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 });
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  // -------------------------------------------------------------------------
  // ARIA wiring: trigger
  // -------------------------------------------------------------------------

  it('renders a trigger with aria-haspopup=menu', async () => {
    await mountVue(() => basicMenu());

    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-haspopup', 'menu');
  });

  it('renders a closed trigger with aria-expanded=false', async () => {
    await mountVue(() => basicMenu());

    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('sets aria-expanded=true on the trigger when the menu is open', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('wires aria-controls from trigger to menu id', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    const menuId = screen.getByRole('button', { name: 'Open menu' }).getAttribute('aria-controls');
    expect(document.getElementById(menuId as string)).toBe(getMenuPopovers()[0]);
  });

  it('renders the menu with role=menu and aria-labelledby pointing at the trigger', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    const triggerId = screen.getByRole('button', { name: 'Open menu' }).id;
    expect(screen.getByRole('menu')).toHaveAttribute('aria-labelledby', triggerId);
  });

  it('takes the trigger name from aria-label', async () => {
    await mountVue(() =>
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger, { 'aria-label': 'Account' }),
        h(DropdownMenuContent, null, () => h(DropdownMenuItem, { onSelect: noop }, () => 'Profile')),
      ]),
    );

    expect(screen.getByRole('button', { name: 'Account' })).toHaveAttribute('aria-haspopup', 'menu');
  });

  it('keeps type="button" on the trigger when a type is passed anyway', async () => {
    await mountVue(() =>
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger, { type: 'submit' as never }, () => 'Open menu'),
        h(DropdownMenuContent, null, () => h(DropdownMenuItem, { onSelect: noop }, () => 'Profile')),
      ]),
    );

    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute('type', 'button');
  });

  it('keeps the generated menu id when an id is passed to the content anyway', async () => {
    await mountVue(() =>
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger, null, () => 'Open menu'),
        h(DropdownMenuContent, { id: 'custom' as never }, () => h(DropdownMenuItem, { onSelect: noop }, () => 'Profile')),
      ]),
    );

    const menuId = screen.getByRole('button', { name: 'Open menu' }).getAttribute('commandfor');
    expect(document.getElementById(menuId as string)).toHaveAttribute('popover', 'auto');
  });

  // -------------------------------------------------------------------------
  // Open / close lifecycle
  // -------------------------------------------------------------------------

  it('does not render the menu when closed', async () => {
    await mountVue(() => basicMenu());

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('shows the menu on trigger click', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('closes the menu on a second trigger click', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens the menu with ArrowDown', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    screen.getByRole('button', { name: 'Open menu' }).focus();

    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('opens the menu with ArrowUp', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    screen.getByRole('button', { name: 'Open menu' }).focus();

    await user.keyboard('{ArrowUp}');

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  // -------------------------------------------------------------------------
  // Focus management
  // -------------------------------------------------------------------------

  it('moves focus to the first menu item when the keyboard opens the menu', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());

    await openWithKeyboard(user);

    expect(document.activeElement).toBe(screen.getAllByRole('menuitem')[0]);
  });

  it('keeps focus on the trigger when a click opens the menu', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open menu' }));
  });

  // -------------------------------------------------------------------------
  // Keyboard: ArrowDown / ArrowUp navigation
  // -------------------------------------------------------------------------

  it('moves focus to the next item with ArrowDown', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    await openWithKeyboard(user);

    await user.keyboard('{ArrowDown}');

    expect(document.activeElement).toBe(screen.getAllByRole('menuitem')[1]);
  });

  it('wraps from the last item to the first with ArrowDown', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    const items = screen.getAllByRole('menuitem');
    items.at(-1)?.focus();

    await user.keyboard('{ArrowDown}');

    expect(document.activeElement).toBe(items[0]);
  });

  it('moves focus to the previous item with ArrowUp', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    await openWithKeyboard(user);
    await user.keyboard('{ArrowDown}');

    await user.keyboard('{ArrowUp}');

    expect(document.activeElement).toBe(screen.getAllByRole('menuitem')[0]);
  });

  // The last enabled item is Settings: the disabled item is skipped.
  it('moves focus to the last item with End', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    await openWithKeyboard(user);

    await user.keyboard('{End}');

    expect(document.activeElement).toBe(screen.getAllByRole('menuitem')[1]);
  });

  it('moves focus to the first item with Home', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    await openWithKeyboard(user);
    await user.keyboard('{End}');

    await user.keyboard('{Home}');

    expect(document.activeElement).toBe(screen.getAllByRole('menuitem')[0]);
  });

  // -------------------------------------------------------------------------
  // Keyboard: Escape
  // -------------------------------------------------------------------------

  it('closes the menu on Escape', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('returns focus to the trigger after closing with Escape', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    const trigger = screen.getByRole('button', { name: 'Open menu' });
    await user.click(trigger);

    await user.keyboard('{Escape}');

    expect(document.activeElement).toBe(trigger);
  });

  // -------------------------------------------------------------------------
  // Click outside
  // -------------------------------------------------------------------------

  it('closes the menu when the user clicks outside', async () => {
    const user = userEvent.setup();
    await mountVue(() => h('div', [h('button', { type: 'button' }, 'Outside'), basicMenu()]));
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.click(screen.getByRole('button', { name: 'Outside' }));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  // -------------------------------------------------------------------------
  // Keyboard: Typeahead
  // -------------------------------------------------------------------------

  it('jumps to the first item matching the typed character', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    await openWithKeyboard(user);

    await user.keyboard('s');

    expect(document.activeElement).toHaveTextContent('Settings');
  });

  // -------------------------------------------------------------------------
  // Item selection
  // -------------------------------------------------------------------------

  it('calls the select listener when an item is clicked', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();
    await mountVue(() => basicMenu({ onSelect: handleSelect }));
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.click(screen.getByRole('menuitem', { name: 'Profile' }));

    expect(handleSelect).toHaveBeenCalledOnce();
  });

  it('closes the menu when an item is clicked', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.click(screen.getByRole('menuitem', { name: 'Profile' }));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('calls the select listener when Enter is pressed on an item', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();
    await mountVue(() => basicMenu({ onSelect: handleSelect }));
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    screen.getAllByRole('menuitem')[0]?.focus();

    await user.keyboard('{Enter}');

    expect(handleSelect).toHaveBeenCalledOnce();
  });

  it('calls the select listener when Space is pressed on an item', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();
    await mountVue(() => basicMenu({ onSelect: handleSelect }));
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    screen.getAllByRole('menuitem')[0]?.focus();

    await user.keyboard(' ');

    expect(handleSelect).toHaveBeenCalledOnce();
  });

  it('does not call the select listener when a disabled item is clicked', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();
    await mountVue(() =>
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger, null, () => 'Open menu'),
        h(DropdownMenuContent, null, () => [
          h(DropdownMenuItem, { onSelect: noop }, () => 'Profile'),
          h(DropdownMenuItem, { onSelect: handleSelect, disabled: true }, () => 'Disabled item'),
        ]),
      ]),
    );
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.click(screen.getByRole('menuitem', { name: 'Disabled item' }));

    expect(handleSelect).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Disabled item ARIA
  // -------------------------------------------------------------------------

  it('sets aria-disabled=true on disabled items', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(screen.getByRole('menuitem', { name: 'Disabled item' })).toHaveAttribute('aria-disabled', 'true');
  });

  // -------------------------------------------------------------------------
  // Separator ARIA
  // -------------------------------------------------------------------------

  it('renders the separator as an hr hidden from assistive technology', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(document.querySelector('hr')).toHaveAttribute('aria-hidden', 'true');
  });

  // -------------------------------------------------------------------------
  // Controlled mode
  // -------------------------------------------------------------------------

  it('respects the controlled open prop', async () => {
    await mountVue(() => basicMenu({ open: true, onUpdateOpen: noop }));

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('emits update:open with false when Escape is pressed in controlled mode', async () => {
    const user = userEvent.setup();
    const handleOpenChange = vi.fn();
    await mountVue(() => basicMenu({ open: true, onUpdateOpen: handleOpenChange }));
    screen.getAllByRole('menuitem')[0]?.focus();

    await user.keyboard('{Escape}');

    expect(handleOpenChange).toHaveBeenCalledWith(false);
  });

  it('emits update:open with true when the user opens the menu', async () => {
    const user = userEvent.setup();
    const handleOpenChange = vi.fn();
    await mountVue(() => basicMenu({ onUpdateOpen: handleOpenChange }));

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(handleOpenChange).toHaveBeenCalledWith(true);
  });

  it('closes the menu when the open prop changes to false', async () => {
    const open = ref(true);
    await mountVue(() => basicMenu({ open: open.value, onUpdateOpen: noop }));

    open.value = false;
    await flush();

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('keeps v-model:open in step when the user closes the menu', async () => {
    const user = userEvent.setup();
    const open = ref(true);
    const Controlled = defineComponent(() => () => [
      basicMenu({ open: open.value, onUpdateOpen: (value) => (open.value = value) }),
    ]);
    await mountVue(Controlled);
    screen.getAllByRole('menuitem')[0]?.focus();

    await user.keyboard('{Escape}');

    expect(open.value).toBe(false);
  });

  // -------------------------------------------------------------------------
  // Submenu: ARIA
  // -------------------------------------------------------------------------

  it('gives the sub-trigger aria-haspopup=menu', async () => {
    const user = userEvent.setup();
    await mountVue(() => menuWithSub());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(screen.getByRole('menuitem', { name: /Preferences/i })).toHaveAttribute('aria-haspopup', 'menu');
  });

  it('gives the sub-trigger aria-expanded=false when the submenu is closed', async () => {
    const user = userEvent.setup();
    await mountVue(() => menuWithSub());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(screen.getByRole('menuitem', { name: /Preferences/i })).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the submenu when the sub-trigger is clicked', async () => {
    const user = userEvent.setup();
    await mountVue(() => menuWithSub());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.click(screen.getByRole('menuitem', { name: /Preferences/i }));

    expect(screen.getAllByRole('menu')).toHaveLength(2);
  });

  it('opens the submenu on ArrowRight from the sub-trigger', async () => {
    const user = userEvent.setup();
    await mountVue(() => menuWithSub());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    screen.getByRole('menuitem', { name: /Preferences/i }).focus();

    await user.keyboard('{ArrowRight}');

    expect(screen.getAllByRole('menu')).toHaveLength(2);
  });

  it('closes the submenu on ArrowLeft from a sub-item', async () => {
    const user = userEvent.setup();
    await mountVue(() => menuWithSub());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await user.click(screen.getByRole('menuitem', { name: /Preferences/i }));
    screen.getByRole('menuitem', { name: 'Light theme' }).focus();

    await user.keyboard('{ArrowLeft}');

    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });

  it('closes the submenu on Escape from a sub-item', async () => {
    const user = userEvent.setup();
    await mountVue(() => menuWithSub());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await user.click(screen.getByRole('menuitem', { name: /Preferences/i }));
    screen.getByRole('menuitem', { name: 'Light theme' }).focus();

    await user.keyboard('{Escape}');

    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });

  // Regression: ArrowDown in a submenu used to move focus through the parent
  // menu's items, submenu items included, and land on the wrong one.
  it("moves ArrowDown inside a submenu to the second submenu item, not the parent menu's second item", async () => {
    const user = userEvent.setup();
    await mountVue(() =>
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger, null, () => 'Open menu'),
        h(DropdownMenuContent, null, () => [
          h(DropdownMenuItem, { onSelect: noop }, () => 'Parent A'),
          h(DropdownMenuItem, { onSelect: noop }, () => 'Parent B'),
          h(DropdownMenuSub, null, () => [
            h(DropdownMenuSubTrigger, null, () => 'Preferences'),
            h(DropdownMenuSubContent, null, () => [
              h(DropdownMenuItem, { onSelect: noop }, () => 'Sub One'),
              h(DropdownMenuItem, { onSelect: noop }, () => 'Sub Two'),
              h(DropdownMenuItem, { onSelect: noop }, () => 'Sub Three'),
            ]),
          ]),
        ]),
      ]),
    );
    await openWithKeyboard(user);
    screen.getByRole('menuitem', { name: /Preferences/i }).focus();
    // ArrowRight enters the previewed submenu at its first item.
    await user.keyboard('{ArrowRight}');

    await user.keyboard('{ArrowDown}');

    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Sub Two' }));
  });

  // -------------------------------------------------------------------------
  // Dev reports
  // -------------------------------------------------------------------------

  it('reports empty content', async () => {
    const user = userEvent.setup();
    await mountVue(() =>
      h(DropdownMenu, null, () => [h(DropdownMenuTrigger, null, () => 'Open'), h(DropdownMenuContent)]),
    );

    await user.click(screen.getByRole('button', { name: 'Open' }));

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-menu> [WCAG 1.3.1]: A menu has no items. Put <button> elements directly inside its <div focusgroup="menu nomemory">.',
    );
  });

  it('reports a SubContent without a SubTrigger', async () => {
    await mountVue(() =>
      h(DropdownMenu, { open: true, 'onUpdate:open': noop }, () => [
        h(DropdownMenuTrigger, null, () => 'Open'),
        h(DropdownMenuContent, null, () =>
          h(DropdownMenuSub, null, () =>
            h(DropdownMenuSubContent, null, () => h(DropdownMenuItem, { onSelect: noop }, () => 'Item')),
          ),
        ),
      ]),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-menu> [WCAG 2.1.1]: A popover has no trigger, so it can never open. Put a <button commandfor="its-id" command="toggle-popover"> right before it.',
    );
  });

  // vue-tsc cannot require a slot, so these name rules of the React types
  // are left to the element's report.
  it('reports a trigger without a name', async () => {
    await mountVue(() =>
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger),
        h(DropdownMenuContent, null, () => h(DropdownMenuItem, { onSelect: noop }, () => 'Profile')),
      ]),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-menu> [WCAG 4.1.2]: The trigger has no accessible name. Add text, aria-label or aria-labelledby.',
    );
  });

  it('reports a trigger with both text and aria-label', async () => {
    await mountVue(() =>
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger, { 'aria-label': 'User menu' }, () => 'Account'),
        h(DropdownMenuContent, null, () => h(DropdownMenuItem, { onSelect: noop }, () => 'Profile')),
      ]),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-menu> [WCAG 2.5.3]: The trigger has both text and aria-label. Keep one: aria-label replaces the visible text for screen readers.',
    );
  });

  it('reports a sub-trigger without a name', async () => {
    await mountVue(() =>
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger, null, () => 'Open menu'),
        h(DropdownMenuContent, null, () =>
          h(DropdownMenuSub, null, () => [
            h(DropdownMenuSubTrigger),
            h(DropdownMenuSubContent, null, () => h(DropdownMenuItem, { onSelect: noop }, () => 'Light theme')),
          ]),
        ),
      ]),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-menu> [WCAG 4.1.2]: A submenu trigger has no accessible name. Add text, aria-label or aria-labelledby.',
    );
  });

  // -------------------------------------------------------------------------
  // CSS classes
  // -------------------------------------------------------------------------

  it('applies the artui-dropdown-trigger class to the trigger', async () => {
    await mountVue(() => basicMenu());

    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveClass('artui-dropdown-trigger');
  });

  it('applies the artui-dropdown-content class to the menu panel', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(getMenuPopovers()[0]).toHaveClass('artui-dropdown-content');
  });

  it('applies the artui-dropdown-item class to each item', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicMenu());

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(screen.getAllByRole('menuitem')[0]).toHaveClass('artui-dropdown-item');
  });

  it('appends a custom class to the menu panel', async () => {
    const user = userEvent.setup();
    await mountVue(() =>
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger, null, () => 'Open menu'),
        h(DropdownMenuContent, { class: 'account-menu' }, () => h(DropdownMenuItem, { onSelect: noop }, () => 'Profile')),
      ]),
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(getMenuPopovers()[0]).toHaveClass('account-menu');
  });

  // -------------------------------------------------------------------------
  // SubContent viewport overflow: flip and clamp
  // -------------------------------------------------------------------------

  // rightSpace = 400 - (300 + 120 + 4) = -24 < 160, so it flips:
  // left = max(4, 300 - 4 - 160) = 136.
  it('flips SubContent to the left when the right edge would overflow the viewport', async () => {
    const user = userEvent.setup();
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 100,
      left: 300,
      width: 120,
      height: 40,
      bottom: 140,
      right: 420,
    } as DOMRect);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 400 });
    await mountVue(() => menuWithSub());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.click(screen.getByRole('menuitem', { name: /Preferences/i }));

    expect(getMenuPopovers().at(-1)).toHaveStyle({ left: '136px' });
  });

  // rightSpace = 1024 - (50 + 120 + 4) = 850 >= 160, so left = 50 + 120 + 4 = 174.
  it('keeps SubContent to the right when the viewport has enough space', async () => {
    const user = userEvent.setup();
    await mountVue(() => menuWithSub());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.click(screen.getByRole('menuitem', { name: /Preferences/i }));

    expect(getMenuPopovers().at(-1)).toHaveStyle({ left: '174px' });
  });

  // top = subTriggerRect.top - contentPadding = 100 - 4 = 96.
  it('positions SubContent top aligned with the sub-trigger', async () => {
    const user = userEvent.setup();
    await mountVue(() => menuWithSub());
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.click(screen.getByRole('menuitem', { name: /Preferences/i }));

    expect(getMenuPopovers().at(-1)).toHaveStyle({ top: '96px' });
  });

  // -------------------------------------------------------------------------
  // Vue
  // -------------------------------------------------------------------------

  it('throws when an item is rendered outside DropdownMenu', async () => {
    await expect(mountVue(() => h(DropdownMenuItem, { onSelect: noop }, () => 'Profile'))).rejects.toThrow(
      '[artui] <DropdownMenuItem> must be rendered inside <DropdownMenu>.',
    );
  });

  // The config compiles the .vue files without `isCustomElement`, as a
  // consumer's would: a host tag Vue tried to resolve would warn here.
  it('mounts without a Vue warning', async () => {
    const { warnings } = await mountVue(() => everyPart());

    expect(warnings).toEqual([]);
  });
});

describe('server rendering (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(TRIGGER_RECT);
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('renders the server HTML that the SSR build renders', async () => {
    const html = await renderVueToString(() => everyPart());

    expect(html).toBe(SERVER_HTML);
  });

  it('renders the trigger, the popover and its items into the server HTML', async () => {
    const html = await renderVueToString(() => menuWithSub());

    expect(
      parse(html).querySelector(
        "artui-menu > button[commandfor][command='toggle-popover'] + [popover] > [focusgroup='menu nomemory'] > button",
      )?.textContent,
    ).toBe('Profile');
  });

  it('points the server-rendered trigger at the server-rendered menu', async () => {
    const page = parse(await renderVueToString(() => basicMenu()));

    const trigger = page.querySelector('button[commandfor]');
    expect(page.querySelector(`[id="${trigger?.getAttribute('commandfor')}"]`)?.getAttribute('popover')).toBe('auto');
  });

  // Vue's server renderer treats `open` as a boolean attribute: open="false"
  // would come out as a bare `open`, which the element reads as open.
  it('does not open a menu bound closed from its server HTML', async () => {
    const container = document.createElement('div');
    container.innerHTML = await renderVueToString(() => everyPart(false));
    document.body.append(container);
    await flush();

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens a menu bound open from its server HTML', async () => {
    const container = document.createElement('div');
    container.innerHTML = await renderVueToString(() => everyPart(true));
    document.body.append(container);
    await flush();

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('hydrates server HTML without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => everyPart());

    expect(warnings).toEqual([]);
  });

  // jsdom has no focusgroup, so the element has added role="menu",
  // role="menuitem" and tabindex="-1" before Vue hydrates.
  it('keeps the menu roles the element added before hydration', async () => {
    await hydrateVue(() => everyPart());

    expect(screen.getByRole('button', { name: 'Open menu' }).nextElementSibling?.firstElementChild).toHaveAttribute(
      'role',
      'menu',
    );
  });

  it('hydrates a menu bound open without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => everyPart(true));

    expect(warnings).toEqual([]);
  });

  it('hydrates a menu bound closed without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => everyPart(false));

    expect(warnings).toEqual([]);
  });

  // Vue patches every prop of a custom element while it hydrates, so the
  // open="false" the server could not write arrives then.
  it('writes open="false" on the host when it hydrates a menu bound closed', async () => {
    await hydrateVue(() => everyPart(false));

    expect(document.querySelector('artui-menu')).toHaveAttribute('open', 'false');
  });

  it('hydrates server HTML without a console error', async () => {
    await hydrateVue(() => menuWithSub());

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('emits update:open after hydration when the user opens the menu', async () => {
    const user = userEvent.setup();
    const handleOpenChange = vi.fn();
    await hydrateVue(() => basicMenu({ onUpdateOpen: handleOpenChange }));

    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    expect(handleOpenChange).toHaveBeenCalledWith(true);
  });

  it('calls the select listener after hydration when an item is clicked', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();
    await hydrateVue(() => basicMenu({ onSelect: handleSelect }));
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    await user.click(screen.getByRole('menuitem', { name: 'Profile' }));

    expect(handleSelect).toHaveBeenCalledOnce();
  });

  it('opens a hydrated menu bound closed when open changes to true', async () => {
    const open = ref(false);
    await hydrateVue(() => basicMenu({ open: open.value, onUpdateOpen: noop }));

    open.value = true;
    await flush();

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('closes a hydrated menu bound open when open changes to false', async () => {
    const open = ref(true);
    await hydrateVue(() => basicMenu({ open: open.value, onUpdateOpen: noop }));

    open.value = false;
    await flush();

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

describe('DropdownMenuContextTrigger (Vue)', () => {
  beforeEach(() => {
    installPlatformShims();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(TRIGGER_RECT);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('opens the menu on a right click in its slot', async () => {
    await mountVue(() => contextMenu());

    rightClick(screen.getByRole('button', { name: 'report.pdf' }));

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('names the menu with menuLabel', async () => {
    await mountVue(() => contextMenu());

    rightClick(screen.getByRole('button', { name: 'report.pdf' }));

    expect(screen.getByRole('menu', { name: 'File actions' })).toBeInTheDocument();
  });

  it('calls the select listener when an item is clicked', async () => {
    const user = userEvent.setup();
    const handleRename = vi.fn();
    await mountVue(() => contextMenu(handleRename));
    rightClick(screen.getByRole('button', { name: 'report.pdf' }));

    await user.click(screen.getByRole('menuitem', { name: 'Rename' }));

    expect(handleRename).toHaveBeenCalledOnce();
  });

  it('renders the area and the popover after it into the server HTML', async () => {
    const html = await renderVueToString(() => contextMenu());

    expect(parse(html).querySelector('artui-menu > [data-artui-context-trigger] + [popover]')).not.toBeNull();
  });

  it('hydrates server HTML without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => contextMenu());

    expect(warnings).toEqual([]);
  });

  it('cannot be used in a DropdownMenuBar', async () => {
    await expect(
      renderVueToString(() =>
        h(DropdownMenuBar, { 'aria-label': 'Document' }, () => [
          h(DropdownMenu, null, () => [
            h(DropdownMenuContextTrigger, { menuLabel: 'File actions' }, () => [h('button', { type: 'button' }, 'report.pdf')]),
          ]),
        ]),
      ),
    ).rejects.toThrow(
      '[artui] <DropdownMenuContextTrigger> cannot be used in <DropdownMenuBar>: a menubar opens its menus from trigger buttons.',
    );
  });
});

describe('DropdownMenuBar (Vue)', () => {
  beforeEach(() => {
    installPlatformShims();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(TRIGGER_RECT);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('renders a menubar with the name it is given', async () => {
    await mountVue(() => documentBar());

    expect(screen.getByRole('menubar', { name: 'Document' })).toBeInTheDocument();
  });

  it('renders each trigger as an item of the menubar', async () => {
    await mountVue(() => documentBar());

    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveAttribute('aria-haspopup', 'menu');
  });

  it('puts the triggers directly in the menubar', async () => {
    await mountVue(() => documentBar());

    expect(document.querySelector('artui-menu')).toBeNull();
  });

  it('moves to the next trigger with ArrowRight', async () => {
    const user = userEvent.setup();
    await mountVue(() => documentBar());
    screen.getByRole('menuitem', { name: 'File' }).focus();

    await user.keyboard('{ArrowRight}');

    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Edit' }));
  });

  it('opens a menu on its last item with ArrowUp', async () => {
    const user = userEvent.setup();
    await mountVue(() => documentBar());
    screen.getByRole('menuitem', { name: 'Edit' }).focus();

    await user.keyboard('{ArrowUp}');

    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Redo' }));
  });

  it('calls the select listener of an item in a menubar menu', async () => {
    const user = userEvent.setup();
    const handleUndo = vi.fn();
    await mountVue(() => documentBar(handleUndo));
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));

    await user.click(screen.getByRole('menuitem', { name: 'Undo' }));

    expect(handleUndo).toHaveBeenCalledOnce();
  });

  it('rejects open on a DropdownMenu in a DropdownMenuBar', async () => {
    await expect(
      renderVueToString(() =>
        h(DropdownMenuBar, { 'aria-label': 'Document' }, () => [
          h(DropdownMenu, { open: false }, () => [h(DropdownMenuTrigger, null, () => 'File')]),
        ]),
      ),
    ).rejects.toThrow('[artui] A <DropdownMenu> inside <DropdownMenuBar> takes no open: the bar opens its menus.');
  });

  it('hydrates server HTML without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => documentBar());

    expect(warnings).toEqual([]);
  });

  it('keeps the tab stops the element set before hydration', async () => {
    await hydrateVue(() => documentBar());

    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveAttribute('tabindex', '-1');
  });
});
