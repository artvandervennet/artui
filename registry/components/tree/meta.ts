import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Tree",
  description:
    "The <artui-tree> custom element turns a nested list into a tree view for application UI: files and folders, a category picker, an outline. Without script it is a nested list with every level shown. The element adds role=\"tree\", treeitem and group, aria-expanded on parents and hides closed branches, and makes the whole tree one Tab stop with a roving tabindex. The keys follow the APG tree view pattern: Up and Down move through the visible items, Right opens a parent or moves to its first child, Left closes it or moves to the parent, Home and End, * opens the siblings, and typing finds an item by its name. selection-mode=\"single\" or \"multiple\" lets the user select items with Enter, Space or a click, apart from focus; an item that is a link becomes the treeitem itself. The element fires artui-expanded-change and artui-selection-change. In React and Vue a missing name, two names, a value of the wrong type for the mode and an item without text are compile errors; in development the element reports wrong markup in every framework, controls inside an item included.",
  status: "beta",
  files: ["tree-element.ts", "tree.css"],
  frameworks: {
    react: { files: ["react/tree.tsx"], registryDependencies: ["lib/use-element-event.ts", "lib/use-required-context.ts"] },
    vue: { files: ["vue/tree-item.vue", "vue/tree.vue"], registryDependencies: ["lib/vue/use-required-inject.ts"] },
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
      description: "Names the tree.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of a visible heading that names the tree.",
    },
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The top-level items.",
      vue: "default slot",
    },
    {
      name: "selectionMode",
      type: '"none" | "single" | "multiple"',
      required: false,
      defaultValue: '"none"',
      description: "Whether the user can select no item, one, or several.",
    },
    {
      name: "value",
      type: "string | string[]",
      required: false,
      when: "single or multiple",
      description: "The selected value, controlled; a list with multiple.",
      vue: "v-model",
    },
    {
      name: "defaultValue",
      type: "string | string[]",
      required: false,
      when: "single or multiple",
      description: "The value selected at first, also in the server HTML.",
    },
    {
      name: "onValueChange",
      type: "(value: string | string[]) => void",
      required: false,
      when: "single or multiple",
      description: "Called when the user selects or unselects an item. Required with value.",
      vue: "@update:model-value",
    },
    {
      name: "expanded",
      type: "string[]",
      required: false,
      description: "The values of the open parents, controlled.",
      vue: "v-model:expanded",
    },
    {
      name: "defaultExpanded",
      type: "string[]",
      required: false,
      description: "The parents open at first, also in the server HTML.",
    },
    {
      name: "onExpandedChange",
      type: "(expanded: string[]) => void",
      required: false,
      description: "Called when the user opens or closes a parent. Required with expanded.",
      vue: "@update:expanded",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-tree>.",
      vue: "class",
    },
    {
      name: "Item.value",
      type: "string",
      required: true,
      description: "Identifies the item in value, expanded and the events. Unique in the tree.",
    },
    {
      name: "Item.label",
      type: "AccessibleText",
      required: false,
      description: "The item's text. Needed when the item holds nested items.",
    },
    {
      name: "Item.children",
      type: "AccessibleText | ReactNode",
      required: false,
      description: "The text of a leaf without label, or the nested items of one with label.",
      vue: "default slot",
    },
    {
      name: "Item.defaultExpanded",
      type: "boolean",
      required: false,
      description: "Opens the item at first, when expanded is not controlled.",
    },
    {
      name: "Item.href",
      type: "string",
      required: false,
      when: "selectionMode none",
      description: "Makes the item a link.",
    },
    {
      name: "Item.aria-current",
      type: '"page" | "location" | "true"',
      required: false,
      description: "Marks the link of the current page.",
    },
    {
      name: "Item.onClick",
      type: "(event: MouseEvent) => void",
      required: false,
      description: "Runs on a click on the item's row, and on Enter and Space.",
      vue: "@click",
    },
    {
      name: "Item.className",
      type: "string",
      required: false,
      description: "Class on the item's <li>.",
      vue: "class",
    },
  ],
  parts: [
    { key: "Tree", react: "Tree", vue: "Tree" },
    {
      key: "Item",
      react: "Tree.Item",
      vue: "TreeItem",
      in: ["Tree", "Item"],
      description: "One <li>. Put nested items inside to make it a parent.",
    },
  ],
  element: {
    tag: "artui-tree",
    attributes: [
      {
        name: "aria-label",
        type: "string",
        required: false,
        oneOf: "name",
        description: "Names the tree. The element moves it to the list.",
      },
      {
        name: "aria-labelledby",
        type: "string",
        required: false,
        oneOf: "name",
        description: "Id of a heading that names the tree. The element moves it to the list.",
      },
      {
        name: "selection-mode",
        type: '"none" | "single" | "multiple"',
        required: false,
        defaultValue: '"none"',
        description: "Whether the user can select no item, one, or several.",
      },
      {
        name: "value",
        type: "string",
        required: false,
        when: "single or multiple",
        description: "The value to select, applied on load and on each change; a JSON array with multiple.",
      },
      {
        name: "expanded",
        type: "string",
        required: false,
        description: "JSON array of the values of the parents to open, applied on load and on each change.",
      },
    ],
    markup: [
      {
        element: "<ul>",
        placement: "direct child",
        required: true,
        description: "The top level; one <li> per item.",
      },
      {
        element: "<li>",
        placement: "in a list of the tree",
        required: true,
        needs: ["text"],
        description: "One item. Its text comes first, then its nested list, if any.",
      },
      {
        element: "<ul>",
        placement: "in an <li>, after its text",
        required: false,
        description: "The children of a parent item.",
      },
      {
        element: "data-value",
        placement: "on an <li>",
        required: false,
        description: "The item's value; without it the value is the item's text.",
      },
      {
        element: "<a href>",
        placement: "the only content of an <li>, before its nested list",
        required: false,
        when: "selection-mode none",
        description: "Makes the item a link; the link becomes the treeitem.",
      },
      {
        element: 'aria-expanded="true"',
        placement: "on an <li>, or the <a> of a link item",
        required: false,
        description: "Opens the parent at first, unless the host has expanded.",
      },
      {
        element: 'aria-selected="true"',
        placement: "on an <li>",
        required: false,
        when: "single or multiple",
        description: "Selects the item at first, unless the host has value.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The markup is a nested list, so it reads as one without script. The element adds tree, treeitem and group, and the browser computes each item's level and position from the nesting.",
    },
    {
      wcag: "2.1.1",
      description:
        "Arrow keys, Home, End, * and typing per the APG tree view; Enter and Space act. The element reports controls inside an item, which the keyboard cannot reach.",
    },
    {
      wcag: "2.4.3",
      description:
        "One Tab stop: the item that had focus last, else the selected item or current page, else the first. When that item sits in a closed branch, the stop is on the branch's visible parent; when a branch closes around focus, focus moves to its parent.",
    },
    {
      wcag: "2.4.7",
      description: "The focused item's row shows an outline, also in forced colours.",
    },
    {
      wcag: "1.4.1",
      description: "A selected row has a background and a bar at its start, so selection is not shown by colour alone.",
    },
    {
      wcag: "2.5.8",
      description: "Rows are 32px tall with a mouse and 44px on touch screens; a parent's toggle spans the row's height and is 24px wide.",
    },
    {
      wcag: "4.1.2",
      description:
        "aria-expanded on parents only, aria-selected only when items can be selected, aria-multiselectable with multiple. React and Vue require exactly one name; the element reports a missing name and an item without text.",
    },
  ],
  examples: [
    {
      name: "Files",
      description: "A file tree with one folder open. Without selection, a parent opens and closes on Enter or a click.",
      code: `<Tree aria-label="Files">
  <Tree.Item value="src" label="src" defaultExpanded>
    <Tree.Item value="src/index.ts">index.ts</Tree.Item>
  </Tree.Item>
  <Tree.Item value="README.md">README.md</Tree.Item>
</Tree>`,
    },
    {
      name: "Single selection",
      description: "One item selected; selection is separate from focus.",
      code: `<Tree aria-label="Files" selectionMode="single" defaultValue="README.md">
  <Tree.Item value="README.md">README.md</Tree.Item>
  <Tree.Item value="LICENSE">LICENSE</Tree.Item>
</Tree>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the nested list and import tree-element.ts once in your bundle. The same markup works in Svelte and Angular templates.",
      code: `<artui-tree aria-label="Files">
  <ul>
    <li aria-expanded="true">src
      <ul>
        <li>index.ts</li>
      </ul>
    </li>
    <li>README.md</li>
  </ul>
</artui-tree>`,
    },
  ],
  related: ["Accordion", "Disclosure", "Nav", "Tabs"],
  donts: [
    {
      code: `<nav aria-label="Docs">
  <artui-tree aria-label="Docs">
    <ul><li><a href="/start">Start</a></li></ul>
  </artui-tree>
</nav>`,
      reason:
        "Site navigation is a list of links, not a tree: visitors expect Tab to move between links. Use <artui-nav>, or nested lists with disclosure buttons. In development the element warns.",
    },
    {
      code: `<li>report.pdf <button type="button">Delete</button></li>`,
      reason:
        "Arrow keys move between items and Tab leaves the tree, so the button cannot be reached. In development the element reports it.",
    },
  ],
};
