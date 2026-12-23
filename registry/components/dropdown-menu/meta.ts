import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "DropdownMenu",
  description:
    "The <artui-menu> custom element turns a <button commandfor command=\"toggle-popover\"> and the popover it opens into a menu button. The invoker buttons open and close the popovers without script. The element adds ARIA state, focus on keyboard opens, typeahead, submenu preview and keys, closing on activation and focus return. Where the browser has no focusgroup, it also sets the menu roles and handles the arrow keys, Home and End. The same menu opens as a context menu from a [data-artui-context-trigger] area on a right click, and <artui-menubar> joins several menus into one menubar for application menus. In React a trigger without an accessible name and an item without onSelect are type errors, and in Vue an item without @select is one; in development the element reports missing names, missing items and broken wiring in every framework.",
  status: "stable",
  files: ["dropdown-menu-element.ts", "menubar-element.ts", "dropdown-menu.css"],
  frameworks: {
    react: { files: ["react/dropdown-menu.tsx"], registryDependencies: ["lib/class-name.ts", "lib/use-element-event.ts", "lib/use-required-context.ts"] },
    vue: {
      files: [
        "vue/dropdown-menu-bar.vue",
        "vue/dropdown-menu-content.vue",
        "vue/dropdown-menu-context-trigger.vue",
        "vue/dropdown-menu-item.vue",
        "vue/dropdown-menu-separator.vue",
        "vue/dropdown-menu-sub-content.vue",
        "vue/dropdown-menu-sub-trigger.vue",
        "vue/dropdown-menu-sub.vue",
        "vue/dropdown-menu-trigger.vue",
        "vue/dropdown-menu.vue",
      ],
      registryDependencies: ["lib/vue/use-required-inject.ts"],
    },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom.ts", "lib/dom-types.ts", "lib/roving-focus.ts", "lib/wcag.ts"],
  props: [
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "One Trigger or ContextTrigger, and one Content.",
    },
    {
      name: "open",
      type: "boolean",
      required: false,
      description: "Whether the menu is open, controlled; left out, the element owns it. Not in a Bar.",
      vue: "v-model:open",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      required: false,
      description: "Called when the user opens or closes the menu. Not in a Bar.",
      vue: "@update:open",
    },
    {
      name: "Trigger.children",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "The button text.",
    },
    {
      name: "Trigger.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name without visible text; draw an icon with CSS through className.",
    },
    {
      name: "Trigger.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the button.",
    },
    {
      name: "Trigger.disabled",
      type: "boolean",
      required: false,
      description: "Disables the button.",
    },
    {
      name: "Trigger.className",
      type: "string",
      required: false,
      description: "Class on the button.",
    },
    {
      name: "ContextTrigger.children",
      type: "ReactNode",
      required: true,
      description: "The area a right click opens the menu in. It must hold something that takes focus.",
      vue: "default slot",
    },
    {
      name: "ContextTrigger.menuLabel",
      type: "AccessibleText",
      required: true,
      description: "The menu's accessible name, such as \"File actions\".",
    },
    {
      name: "ContextTrigger.className",
      type: "string",
      required: false,
      description: "Class on the area's <div>.",
    },
    {
      name: "Bar.children",
      type: "ReactNode",
      required: true,
      description: "One DropdownMenu per menu, each with a Trigger.",
      vue: "default slot",
    },
    {
      name: "Bar.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Names the menubar, such as \"Document\".",
    },
    {
      name: "Bar.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the menubar.",
    },
    {
      name: "Bar.className",
      type: "string",
      required: false,
      description: "Class on <artui-menubar>.",
    },
    {
      name: "Content.children",
      type: "ReactNode",
      required: true,
      description: "Items, separators and submenus.",
    },
    {
      name: "Content.className",
      type: "string",
      required: false,
      description: "Class on the menu popover.",
    },
    {
      name: "Item.children",
      type: "ReactNode",
      required: true,
      description: "The item's text.",
    },
    {
      name: "Item.onSelect",
      type: "() => void",
      required: true,
      description: "Runs on click, Enter and Space; the menu then closes.",
    },
    {
      name: "Item.disabled",
      type: "boolean",
      required: false,
      description: "Sets aria-disabled; the item stays in the menu and onSelect does not run.",
    },
    {
      name: "Item.className",
      type: "string",
      required: false,
      description: "Class on the item <button>.",
    },
    {
      name: "Separator.className",
      type: "string",
      required: false,
      description: "Class on the <hr>.",
    },
    {
      name: "Sub.children",
      type: "ReactNode",
      required: true,
      description: "One SubTrigger and one SubContent.",
    },
    {
      name: "SubTrigger.children",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "The item text.",
    },
    {
      name: "SubTrigger.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name without visible text.",
    },
    {
      name: "SubTrigger.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the item.",
    },
    {
      name: "SubTrigger.disabled",
      type: "boolean",
      required: false,
      description: "Sets aria-disabled; the submenu does not open.",
    },
    {
      name: "SubTrigger.className",
      type: "string",
      required: false,
      description: "Class on the submenu's <button>.",
    },
    {
      name: "SubContent.children",
      type: "ReactNode",
      required: true,
      description: "The submenu's items and separators.",
    },
    {
      name: "SubContent.className",
      type: "string",
      required: false,
      description: "Class on the submenu popover.",
    },
  ],
  parts: [
    {
      key: "Bar",
      react: "DropdownMenu.Bar",
      vue: "DropdownMenuBar",
      when: "menubar",
      description: "Goes around several DropdownMenus and makes them one menubar: one tab stop, arrow keys between the menus.",
    },
    { key: "DropdownMenu", react: "DropdownMenu", vue: "DropdownMenu" },
    {
      key: "Trigger",
      react: "DropdownMenu.Trigger",
      vue: "DropdownMenuTrigger",
      in: ["DropdownMenu"],
      description: "The <button> that opens the menu. It sets type, command, commandfor and the aria-* state itself.",
    },
    {
      key: "ContextTrigger",
      react: "DropdownMenu.ContextTrigger",
      vue: "DropdownMenuContextTrigger",
      in: ["DropdownMenu"],
      when: "context menu",
      description: "In place of Trigger: a right click in it, or the context-menu key while focus is in it, opens the menu there.",
    },
    { key: "Content", react: "DropdownMenu.Content", vue: "DropdownMenuContent", in: ["DropdownMenu"] },
    { key: "Item", react: "DropdownMenu.Item", vue: "DropdownMenuItem", in: ["Content", "SubContent"] },
    { key: "Separator", react: "DropdownMenu.Separator", vue: "DropdownMenuSeparator", in: ["Content", "SubContent"] },
    { key: "Sub", react: "DropdownMenu.Sub", vue: "DropdownMenuSub", in: ["Content"] },
    { key: "SubTrigger", react: "DropdownMenu.SubTrigger", vue: "DropdownMenuSubTrigger", in: ["Sub"] },
    { key: "SubContent", react: "DropdownMenu.SubContent", vue: "DropdownMenuSubContent", in: ["Sub"] },
  ],
  element: {
    tag: "artui-menu",
    attributes: [
      {
        name: "open",
        type: '"true" | "false"',
        required: false,
        description: "Opens or closes the menu when the value changes; left out, the user does.",
      },
    ],
    markup: [
      {
        element: "<button commandfor>",
        placement: "direct child",
        required: true,
        needs: ["commandfor", "command"],
        needsOneOf: ["text", "aria-label", "aria-labelledby"],
        description: "The trigger: commandfor is the id of the menu it opens, command=\"toggle-popover\".",
      },
      {
        element: "[data-artui-context-trigger]",
        placement: "direct child, in place of the trigger",
        required: true,
        when: "context menu",
        description: "The area a right click opens the menu in. It must hold something that takes focus; name the menu with aria-label on its focusgroup <div>.",
      },
      {
        element: "<artui-menubar>",
        placement: "in place of <artui-menu>",
        required: true,
        needsOneOf: ["aria-label", "aria-labelledby"],
        when: "menubar",
        description: "Holds each menu's trigger and popover as direct children; import menubar-element.ts. The element sets role=\"menubar\" and role=\"menuitem\".",
      },
      {
        element: "<div popover>",
        placement: "right after its trigger",
        required: true,
        needs: ["id"],
        description: "The menu.",
      },
      {
        element: '<div focusgroup="menu nomemory">',
        placement: "directly in each popover",
        required: true,
        description: "Holds the items. Don't add role=\"menu\" or role=\"menuitem\": they stop focusgroup from inferring them.",
      },
      {
        element: "<button>",
        placement: "in the focusgroup <div>",
        required: true,
        needs: ["text"],
        description: "An item; run its action on click.",
      },
      {
        element: "<hr>",
        placement: "in the focusgroup <div>",
        required: false,
        description: "A separator between items.",
      },
      {
        element: "submenu",
        placement: "in the focusgroup <div>",
        required: false,
        description: "An item <button> with commandfor and command=\"toggle-popover\", then its own <div popover>.",
      },
      {
        element: 'aria-disabled="true"',
        placement: "on an item",
        required: false,
        description: "Disables the item; the element stops its click.",
      },
      {
        element: "aria-label",
        placement: "on a focusgroup <div>",
        required: false,
        description: "Names the menu. Required for a context menu, which has no trigger to take the name from.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "Items are <button> elements in a <div focusgroup=\"menu nomemory\">. Separators are hidden from screen readers.",
    },
    {
      wcag: "2.1.1",
      description:
        "Arrow keys, Home, End and typeahead move between items. Enter and Space activate; Escape closes one level. A context menu also opens from the keyboard, so its area must hold something that takes focus; the element reports one that does not. A menubar is one tab stop, with Left and Right between its menus.",
    },
    {
      wcag: "2.4.3",
      description:
        "A keyboard open focuses the first item; a click leaves focus on the trigger. Escape and activating an item return focus to the trigger, or for a context menu to where focus was before it opened.",
    },
    {
      wcag: "2.4.7",
      description:
        "The trigger and items show a :focus-visible outline that stays visible in forced-colors mode.",
    },
    {
      wcag: "2.5.3",
      description:
        "In development the element reports a trigger with both visible text and aria-label.",
    },
    {
      wcag: "2.5.5",
      description:
        "The root trigger is at least 44 by 44 px.",
    },
    {
      wcag: "4.1.2",
      description:
        "Triggers get aria-haspopup, aria-controls and aria-expanded. Each menu is named after its trigger. A context menu needs its own name, and a menubar needs one too: both are type errors without.",
    },
  ],
  examples: [
    {
      name: "Basic menu",
      description: "Uncontrolled dropdown with items and a separator.",
      code: `<DropdownMenu>
  <DropdownMenu.Trigger>Account</DropdownMenu.Trigger>
  <DropdownMenu.Content>
    <DropdownMenu.Item onSelect={() => navigate('/profile')}>Profile</DropdownMenu.Item>
    <DropdownMenu.Item onSelect={() => navigate('/settings')}>Settings</DropdownMenu.Item>
    <DropdownMenu.Separator />
    <DropdownMenu.Item onSelect={signOut}>Sign out</DropdownMenu.Item>
  </DropdownMenu.Content>
</DropdownMenu>`,
    },
    {
      name: "With submenu",
      description: "A submenu opens beside its trigger and flips to the left when the right side has no room.",
      code: `<DropdownMenu>
  <DropdownMenu.Trigger>Account</DropdownMenu.Trigger>
  <DropdownMenu.Content>
    <DropdownMenu.Item onSelect={() => navigate('/profile')}>Profile</DropdownMenu.Item>
    <DropdownMenu.Sub>
      <DropdownMenu.SubTrigger>Preferences</DropdownMenu.SubTrigger>
      <DropdownMenu.SubContent>
        <DropdownMenu.Item onSelect={() => setTheme('light')}>Light theme</DropdownMenu.Item>
        <DropdownMenu.Item onSelect={() => setTheme('dark')}>Dark theme</DropdownMenu.Item>
      </DropdownMenu.SubContent>
    </DropdownMenu.Sub>
  </DropdownMenu.Content>
</DropdownMenu>`,
    },
    {
      name: "Context menu",
      description: "A right click in the area, or the context-menu key while focus is in it, opens the menu at that spot. Shift with a right click keeps the browser's own menu. Offer every action somewhere else too.",
      code: `<DropdownMenu>
  <DropdownMenu.ContextTrigger menuLabel="File actions">
    <button type="button" onClick={openFile}>report.pdf</button>
  </DropdownMenu.ContextTrigger>
  <DropdownMenu.Content>
    <DropdownMenu.Item onSelect={rename}>Rename</DropdownMenu.Item>
    <DropdownMenu.Item onSelect={remove}>Delete</DropdownMenu.Item>
  </DropdownMenu.Content>
</DropdownMenu>`,
    },
    {
      name: "Menubar",
      description: "Application menus such as File and Edit in one row: one tab stop, Left and Right between the menus. Not for site navigation.",
      code: `<DropdownMenu.Bar aria-label="Document">
  <DropdownMenu>
    <DropdownMenu.Trigger>File</DropdownMenu.Trigger>
    <DropdownMenu.Content>
      <DropdownMenu.Item onSelect={save}>Save</DropdownMenu.Item>
    </DropdownMenu.Content>
  </DropdownMenu>
  <DropdownMenu>
    <DropdownMenu.Trigger>Edit</DropdownMenu.Trigger>
    <DropdownMenu.Content>
      <DropdownMenu.Item onSelect={undo}>Undo</DropdownMenu.Item>
    </DropdownMenu.Content>
  </DropdownMenu>
</DropdownMenu.Bar>`,
    },
    {
      name: "Controlled",
      description: "Menu opened and closed from external state. onOpenChange reports the changes the user makes.",
      code: `const [open, setOpen] = useState(false);

<DropdownMenu open={open} onOpenChange={setOpen}>
  <DropdownMenu.Trigger>Account</DropdownMenu.Trigger>
  <DropdownMenu.Content>
    <DropdownMenu.Item onSelect={() => navigate('/profile')}>Profile</DropdownMenu.Item>
  </DropdownMenu.Content>
</DropdownMenu>`,
    },
    {
      name: "Icon-only trigger",
      description:
        "Trigger with no visible text: aria-label provides the accessible name. With aria-label the Trigger takes no children, so the icon comes from CSS on the class.",
      code: `<DropdownMenu>
  <DropdownMenu.Trigger aria-label="User menu" className="user-menu-trigger" />
  <DropdownMenu.Content>
    <DropdownMenu.Item onSelect={signOut}>Sign out</DropdownMenu.Item>
  </DropdownMenu.Content>
</DropdownMenu>`,
    },
    {
      name: "Disabled items",
      description: "Individual items can be disabled without disabling the whole menu.",
      code: `<DropdownMenu>
  <DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
  <DropdownMenu.Content>
    <DropdownMenu.Item onSelect={publish}>Publish</DropdownMenu.Item>
    <DropdownMenu.Item onSelect={archive} disabled>Archive (unavailable)</DropdownMenu.Item>
  </DropdownMenu.Content>
</DropdownMenu>`,
    },
    {
      name: "Vue",
      description:
        "Import the parts from the Vue layer files the CLI writes (dropdown-menu.vue, dropdown-menu-trigger.vue or dropdown-menu-context-trigger.vue, dropdown-menu-content.vue, dropdown-menu-item.vue, dropdown-menu-separator.vue, and dropdown-menu-sub.vue, dropdown-menu-sub-trigger.vue and dropdown-menu-sub-content.vue for submenus, dropdown-menu-bar.vue for a menubar). v-model:open holds the open state; leave it out and the element owns it. @select is required on every DropdownMenuItem. The slot of a trigger is its name. vue-tsc rejects an item without @select and a trigger with both aria-label and aria-labelledby; a trigger with no name, or with text and aria-label, compiles and is reported in development. No isCustomElement setting is needed.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import DropdownMenu from '@/components/ui/vue/dropdown-menu.vue';
import DropdownMenuContent from '@/components/ui/vue/dropdown-menu-content.vue';
import DropdownMenuItem from '@/components/ui/vue/dropdown-menu-item.vue';
import DropdownMenuSeparator from '@/components/ui/vue/dropdown-menu-separator.vue';
import DropdownMenuTrigger from '@/components/ui/vue/dropdown-menu-trigger.vue';

const open = ref(false);

function copyLink() {
  navigator.clipboard.writeText(location.href);
}

function printPage() {
  window.print();
}
</script>

<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger>Share</DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuItem @select="copyLink">Copy link</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem @select="printPage">Print</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the trigger and the popover yourself and import dropdown-menu-element.ts once in your bundle. The same markup works in Svelte and Angular templates; for svelte-check, declare focusgroup?: string on HTMLAttributes in a module that augments svelte/elements. The invoker button opens and closes the popover without script. Host attribute: open (\"true\" or \"false\") opens and closes the menu from outside. Event: artui-open-change on the host, detail { open: boolean }, when the user opens or closes the menu. Handle an item with its native click event; mark an unavailable item with aria-disabled=\"true\". A submenu is a <button commandfor command=\"toggle-popover\"> in the menu, followed directly by its own popover. Write no menu roles: focusgroup infers them, and the element sets them where the browser has no focusgroup. For a context menu, put a <div data-artui-context-trigger> in place of the trigger and aria-label on the focusgroup. For a menubar, use <artui-menubar aria-label> in place of <artui-menu>, with each trigger and its popover directly in it, and import menubar-element.ts.",
      code: `<artui-menu>
  <button type="button" commandfor="account" command="toggle-popover">Account</button>
  <div id="account" popover>
    <div focusgroup="menu nomemory">
      <button type="button">Profile</button>
      <button type="button">Settings</button>
      <hr aria-hidden="true">
      <button type="button" aria-disabled="true">Billing</button>
      <button type="button" commandfor="theme" command="toggle-popover">Theme</button>
      <div id="theme" popover>
        <div focusgroup="menu nomemory">
          <button type="button">Light</button>
          <button type="button">Dark</button>
        </div>
      </div>
    </div>
  </div>
</artui-menu>`,
    },
  ],
  related: ["Dialog", "Nav"],
  donts: [
    {
      code: `<DropdownMenu.Trigger />`,
      reason:
        "No accessible name. A type error in React: every Trigger must have children, aria-label, or aria-labelledby so screen reader users know what the menu is for. In Vue an empty DropdownMenuTrigger compiles; in development the element reports \"The trigger has no accessible name\" (WCAG 4.1.2).",
    },
    {
      code: `<DropdownMenu.Trigger>{""}</DropdownMenu.Trigger>`,
      reason:
        "An empty string is not an accessible name. This compiles, because children is typed as string, but in development the element reports \"The trigger has no accessible name\" (WCAG 4.1.2).",
    },
    {
      code: `<DropdownMenu.Item>Profile</DropdownMenu.Item>`,
      reason:
        "Missing onSelect. A type error: every Item must declare what happens when it is selected. In Vue, vue-tsc reports a DropdownMenuItem without @select. With the element alone, in HTML, Svelte or Angular, an item without a click handler cannot be detected, so only the React and Vue layers enforce this rule.",
    },
    {
      code: `<DropdownMenu.Content>{false}</DropdownMenu.Content>`,
      reason:
        "Empty content. In development the element reports \"A menu has no items\" (WCAG 1.3.1). A menu with no items gives keyboard and screen reader users nothing to interact with.",
    },
    {
      code: `<div id="account" popover>
  <div focusgroup="menu nomemory">
    <div>Profile</div>
  </div>
</div>`,
      reason:
        "Menu items must be <button> elements, so Enter and Space activate them without script. The element reports any element in the menu other than a <button>, an <hr> or a submenu popover in development (WCAG 2.1.1).",
    },
    {
      code: `<DropdownMenu.Bar aria-label="Site">
  <a href="/docs">Docs</a>
  <a href="/blog">Blog</a>
</DropdownMenu.Bar>`,
      reason:
        "A menubar is for application commands such as File and Edit. Screen readers announce it as an application menu, so a row of site links in one is misleading: use Nav. In development the element reports a menubar of links (WCAG 1.3.1).",
    },
    {
      code: `<DropdownMenu.ContextTrigger menuLabel="Row actions">
  <div>Invoice 2041</div>
</DropdownMenu.ContextTrigger>`,
      reason:
        "Nothing in the area takes focus, so keyboard users cannot open the menu. In development the element reports it (WCAG 2.1.1). And even then, a context menu is never the only way to an action: put each one in a visible button or menu too.",
    },
  ],
};
