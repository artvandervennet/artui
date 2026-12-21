import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "DropdownMenu",
  description:
    "The <artui-menu> custom element turns a <button commandfor command=\"toggle-popover\"> and the popover it opens into a menu button. The invoker buttons open and close the popovers without script. The element adds ARIA state, focus on keyboard opens, typeahead, submenu preview and keys, closing on activation and focus return. Where the browser has no focusgroup, it also sets the menu roles and handles the arrow keys, Home and End. In React a trigger without an accessible name and an item without onSelect are type errors, and in Vue an item without @select is one; in development the element reports missing names, missing items and broken wiring in every framework.",
  status: "stable",
  files: ["dropdown-menu-element.ts", "dropdown-menu.css"],
  frameworks: {
    react: { files: ["react/dropdown-menu.tsx"], registryDependencies: ["lib/class-name.ts", "lib/use-element-event.ts", "lib/use-required-context.ts"] },
    vue: {
      files: [
        "vue/dropdown-menu-content.vue",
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
      description: "One Trigger and one Content.",
    },
    {
      name: "open",
      type: "boolean",
      required: false,
      description: "Whether the menu is open, controlled; left out, the element owns it.",
      vue: "v-model:open",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      required: false,
      description: "Called when the user opens or closes the menu.",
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
    { key: "DropdownMenu", react: "DropdownMenu", vue: "DropdownMenu" },
    {
      key: "Trigger",
      react: "DropdownMenu.Trigger",
      vue: "DropdownMenuTrigger",
      in: ["DropdownMenu"],
      description: "The <button> that opens the menu. It sets type, command, commandfor and the aria-* state itself.",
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
        description: "Names the menu.",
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
        "Arrow keys, Home, End and typeahead move between items. Enter and Space activate; Escape closes one level.",
    },
    {
      wcag: "2.4.3",
      description:
        "A keyboard open focuses the first item; a click leaves focus on the trigger. Escape and activating an item return focus to the trigger.",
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
        "Triggers get aria-haspopup, aria-controls and aria-expanded. Each menu is named after its trigger.",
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
        "Import the parts from the Vue layer files the CLI writes (dropdown-menu.vue, dropdown-menu-trigger.vue, dropdown-menu-content.vue, dropdown-menu-item.vue, dropdown-menu-separator.vue, and dropdown-menu-sub.vue, dropdown-menu-sub-trigger.vue and dropdown-menu-sub-content.vue for submenus). v-model:open holds the open state; leave it out and the element owns it. @select is required on every DropdownMenuItem. The slot of a trigger is its name. vue-tsc rejects an item without @select and a trigger with both aria-label and aria-labelledby; a trigger with no name, or with text and aria-label, compiles and is reported in development. No isCustomElement setting is needed.",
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
        "Write the trigger and the popover yourself and import dropdown-menu-element.ts once in your bundle. The same markup works in Svelte and Angular templates; for svelte-check, declare focusgroup?: string on HTMLAttributes in a module that augments svelte/elements. The invoker button opens and closes the popover without script. Host attribute: open (\"true\" or \"false\") opens and closes the menu from outside. Event: artui-open-change on the host, detail { open: boolean }, when the user opens or closes the menu. Handle an item with its native click event; mark an unavailable item with aria-disabled=\"true\". A submenu is a <button commandfor command=\"toggle-popover\"> in the menu, followed directly by its own popover. Write no menu roles: focusgroup infers them, and the element sets them where the browser has no focusgroup.",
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
  related: ["Dialog"],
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
  ],
};
