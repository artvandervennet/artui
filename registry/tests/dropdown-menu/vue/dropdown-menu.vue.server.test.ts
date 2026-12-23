// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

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

const noop = (): void => {};

function renderEveryPart(open?: boolean): Promise<string> {
  return renderToString(
    createSSRApp(() =>
      h(DropdownMenu, { open }, () => [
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
      ]),
    ),
  );
}

describe('DropdownMenu (Vue) on the server', () => {
  it('renders the trigger, the menus and their items into the server HTML', async () => {
    const html = await renderEveryPart();

    expect(html).toBe(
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
        '<!--]--></artui-menu>',
    );
  });

  it('renders open on the host of a menu bound open', async () => {
    const html = await renderEveryPart(true);

    expect(html.startsWith('<artui-menu open>')).toBe(true);
  });

  // `open` is a boolean attribute to the server renderer: open="false" would
  // come out as a bare `open`, which the element reads as open.
  it('renders no open on the host of a menu bound closed', async () => {
    const html = await renderEveryPart(false);

    expect(html.startsWith('<artui-menu><!--[-->')).toBe(true);
  });

  it('renders a context menu area, its name and its popover into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(DropdownMenu, null, () => [
          h(DropdownMenuContextTrigger, { menuLabel: 'File actions' }, () => [h('button', { type: 'button' }, 'report.pdf')]),
          h(DropdownMenuContent, null, () => [h(DropdownMenuItem, { onSelect: noop }, () => 'Rename')]),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-menu><!--[-->' +
        '<div data-artui-context-trigger class="artui-dropdown-context-trigger"><span id="v-0-trigger" hidden>File actions</span><!--[--><button type="button">report.pdf</button><!--]--></div>' +
        '<div id="v-0-menu" popover="auto" class="artui-dropdown-content"><div focusgroup="menu nomemory" aria-labelledby="v-0-trigger"><!--[-->' +
        '<button type="button" class="artui-dropdown-item"><!--[-->Rename<!--]--></button>' +
        '<!--]--></div></div>' +
        '<!--]--></artui-menu>',
    );
  });

  it('renders a menubar with its triggers and popovers directly in it', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(DropdownMenuBar, { 'aria-label': 'Document' }, () => [
          h(DropdownMenu, null, () => [
            h(DropdownMenuTrigger, null, () => 'File'),
            h(DropdownMenuContent, null, () => [h(DropdownMenuItem, { onSelect: noop }, () => 'New')]),
          ]),
        ]),
      ),
    );

    expect(html).toBe(
      '<artui-menubar role="menubar" aria-label="Document"><!--[--><!--[-->' +
        '<button type="button" id="v-0-trigger" commandfor="v-0-menu" command="toggle-popover" role="menuitem" aria-haspopup="menu" aria-expanded="false" aria-controls="v-0-menu" class="artui-dropdown-trigger"><!--[-->File<!--]--></button>' +
        '<div id="v-0-menu" popover="auto" class="artui-dropdown-content"><div focusgroup="menu nomemory" aria-labelledby="v-0-trigger"><!--[-->' +
        '<button type="button" class="artui-dropdown-item"><!--[-->New<!--]--></button>' +
        '<!--]--></div></div>' +
        '<!--]--><!--]--></artui-menubar>',
    );
  });
});
