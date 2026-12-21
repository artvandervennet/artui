import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Toolbar",
  description:
    "The <artui-toolbar> custom element turns a named row of controls, any mix of buttons, toggles, menu buttons, links and form controls, into the WAI-ARIA toolbar pattern: one Tab stop, with the arrow keys moving between the controls. It finds the controls in the DOM, so other artui elements work inside it without imports, keeps a roving tabindex on them (the control that last had focus is the Tab stop), moves with Left and Right (Up and Down when vertical), Home and End, wrapping at the ends and swapped in right-to-left text, and leaves a key to a control that needs it, such as the caret keys of a text field. Controls with aria-disabled=\"true\" stay focusable and the element ignores clicks on them. role=\"group\" clusters and role=\"separator\" rules divide the row. In React and Vue a toolbar or group without a name, or with two, is a compile error; in development the element reports a missing name in every framework and warns about fewer than 3 controls, a natively disabled control and a control that takes the arrow keys in the middle of the row.",
  status: "beta",
  files: ["toolbar-element.ts", "toolbar.css"],
  frameworks: {
    react: { files: ["react/toolbar.tsx"], registryDependencies: ["lib/use-required-context.ts"] },
    vue: {
      files: ["vue/toolbar.vue", "vue/toolbar-group.vue", "vue/toolbar-separator.vue"],
      registryDependencies: ["lib/vue/use-required-inject.ts"],
    },
  },
  registryDependencies: [
    "lib/a11y-types.ts",
    "lib/accessible-name.ts",
    "lib/artui-element.ts",
    "lib/dev-report.css",
    "lib/dev-report.ts",
    "lib/dom.ts",
    "lib/roving-focus.ts",
    "lib/wcag.ts",
  ],
  props: [
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of the toolbar, such as \"Text formatting\".",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of a visible heading that names the toolbar.",
    },
    {
      name: "orientation",
      type: "\"horizontal\" | \"vertical\"",
      required: false,
      defaultValue: "\"horizontal\"",
      description: "Left and Right, or Up and Down, move between the controls.",
    },
    {
      name: "aria-controls",
      type: "string",
      required: false,
      description: "Id of the one element the toolbar acts on, such as the editor.",
    },
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The controls, groups and separators, in any mix.",
      vue: "default slot",
      vueType: "slot",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-toolbar>.",
      vue: "class",
    },
    {
      name: "Group.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of the group, such as \"Alignment\".",
    },
    {
      name: "Group.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the group.",
    },
    {
      name: "Group.children",
      type: "ReactNode",
      required: true,
      description: "The controls in the group.",
      vue: "default slot",
      vueType: "slot",
    },
    {
      name: "Group.className",
      type: "string",
      required: false,
      description: "Class on the group.",
      vue: "class",
    },
    {
      name: "Separator.className",
      type: "string",
      required: false,
      description: "Class on the separator.",
      vue: "class",
    },
  ],
  parts: [
    { key: "Toolbar", react: "Toolbar", vue: "Toolbar" },
    {
      key: "Group",
      react: "Toolbar.Group",
      vue: "ToolbarGroup",
      in: ["Toolbar"],
      description: "A <div role=\"group\"> around a named cluster of controls.",
    },
    {
      key: "Separator",
      react: "Toolbar.Separator",
      vue: "ToolbarSeparator",
      in: ["Toolbar"],
      description: "A <div role=\"separator\"> drawn as a thin rule; the arrow keys pass over it.",
    },
  ],
  element: {
    tag: "artui-toolbar",
    attributes: [
      {
        name: "aria-label",
        type: "string",
        required: false,
        oneOf: "name",
        description: "Name of the toolbar, such as \"Text formatting\".",
      },
      {
        name: "aria-labelledby",
        type: "string",
        required: false,
        oneOf: "name",
        description: "Id of a visible heading that names the toolbar.",
      },
      {
        name: "orientation",
        type: "\"horizontal\" | \"vertical\"",
        required: false,
        defaultValue: "\"horizontal\"",
        description: "Left and Right, or Up and Down, move between the controls; vertical stacks them.",
      },
    ],
    markup: [
      {
        element: "controls",
        placement: "any depth",
        required: true,
        description: "3 or more: <button>, <a href>, <input>, <select> or artui elements. The element sets their tabindex.",
      },
      {
        element: "<div role=\"group\">",
        placement: "around some controls",
        required: false,
        needsOneOf: ["aria-label", "aria-labelledby"],
        description: "A named cluster.",
      },
      {
        element: "<div role=\"separator\">",
        placement: "between controls or groups",
        required: false,
        description: "A thin rule; the element sets its aria-orientation.",
      },
      {
        element: "aria-disabled=\"true\"",
        placement: "on a control",
        required: false,
        description: "Unavailable but focusable; the element ignores clicks on it.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "2.1.1",
      description:
        "Tab reaches the toolbar once and the arrow keys, Home and End reach every control in it, also in Safari, which leaves buttons and links out of the Tab order unless they carry a tabindex. A key a control needs itself, such as the caret keys of a text field, stays with that control.",
    },
    {
      wcag: "2.4.3",
      description:
        "Focus moves through the controls in the order they appear; Tab leaves the toolbar and coming back lands on the control that last had focus, or on the first after a text field, which keeps the arrow keys.",
    },
    {
      wcag: "4.1.2",
      description:
        "The host is role=\"toolbar\" with aria-orientation and a required name. Controls with aria-disabled=\"true\" stay focusable, so screen reader users find them, and the element ignores clicks on them.",
    },
    {
      wcag: "1.3.1",
      description:
        "A cluster is role=\"group\" with a required name; a separator is role=\"separator\" with the orientation set by the element.",
    },
  ],
  examples: [
    {
      name: "Text formatting",
      description: "Toggles in a named group, a separator and an action button: one Tab stop for all of them.",
      code: `<Toolbar aria-label="Text formatting" aria-controls="editor">
  <Toolbar.Group aria-label="Style">
    <Toggle>Bold</Toggle>
    <Toggle>Italic</Toggle>
  </Toolbar.Group>
  <Toolbar.Separator />
  <Button onClick={copy}>Copy</Button>
</Toolbar>`,
    },
    {
      name: "Vertical",
      description: "Up and Down move between the tools; the separator turns horizontal.",
      code: `<Toolbar aria-label="Drawing tools" orientation="vertical">
  <Button>Pen</Button>
  <Button>Eraser</Button>
  <Toolbar.Separator />
  <Button>Fill</Button>
</Toolbar>`,
    },
    {
      name: "Vue",
      description: "Import Toolbar, ToolbarGroup and ToolbarSeparator; vue-tsc requires a name on the toolbar and each group.",
      code: `<script setup lang="ts">
import Toolbar from '@/components/ui/vue/toolbar.vue';
import ToolbarGroup from '@/components/ui/vue/toolbar-group.vue';
import ToolbarSeparator from '@/components/ui/vue/toolbar-separator.vue';
</script>

<template>
  <Toolbar aria-label="Text formatting">
    <ToolbarGroup aria-label="Style">
      <Toggle label="Bold" />
      <Toggle label="Italic" />
    </ToolbarGroup>
    <ToolbarSeparator />
    <Button label="Copy" @click="copy" />
  </Toolbar>
</template>`,
    },
    {
      name: "Plain HTML",
      description: "Import toolbar-element.ts once in your bundle. The same markup works in Svelte and Angular templates.",
      code: `<artui-toolbar aria-label="Text formatting">
  <button type="button">Undo</button>
  <button type="button">Redo</button>
  <div role="separator"></div>
  <button type="button">Copy</button>
</artui-toolbar>`,
    },
  ],
  related: ["Toggle", "Button", "DropdownMenu"],
  donts: [
    {
      code: `<Toolbar aria-label="Formatting">
  <Button>Bold</Button>
  <input aria-label="Search" />
  <Button>Italic</Button>
</Toolbar>`,
      reason:
        "The text field keeps Left and Right for its caret, so the arrow keys stop there. Put it last, or outside the toolbar. In development the element warns.",
    },
    {
      code: `<Toolbar aria-label="Formatting">
  <Button disabled>Undo</Button>
  …
</Toolbar>`,
      reason:
        "A disabled button cannot take focus, so screen reader users never learn it is there. Use focusableWhenDisabled. In development the element warns.",
    },
  ],
};
