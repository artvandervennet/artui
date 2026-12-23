import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Tabs",
  description:
    "The <artui-tabs> custom element turns a tab list of <button>s and one panel per tab into the WAI-ARIA tabs pattern. Tabs and panels pair by value. The element adds the roles, ids and relations the markup left out, keeps aria-selected and a roving tabindex on the tabs, moves between them with the arrow keys (following orientation and writing direction), Home and End, and hides the other panels with hidden=\"until-found\", so find-in-page reaches them and selects their tab. Selection follows focus by default; activation=\"manual\" waits for Enter or Space. Disabled tabs stay focusable. Without script the tab list is hidden and every panel shows. In React and Vue a tab list without a name, or Tabs without a selected value, is a compile error; in development the element reports broken markup in every framework.",
  status: "beta",
  files: ["tabs-element.ts", "tabs.css"],
  frameworks: {
    react: { files: ["react/tabs.tsx"], registryDependencies: ["lib/use-element-event.ts", "lib/use-required-context.ts"] },
    vue: {
      files: ["vue/tab-list.vue", "vue/tab-panel.vue", "vue/tab.vue", "vue/tabs.vue"],
      registryDependencies: ["lib/vue/use-required-inject.ts"],
    },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom.ts", "lib/roving-focus.ts", "lib/wcag.ts"],
  props: [
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "One List, then one Panel per tab.",
    },
    {
      name: "value",
      type: "string",
      required: false,
      oneOf: "value",
      description: "The selected tab, controlled.",
      vue: "v-model",
    },
    {
      name: "defaultValue",
      type: "string",
      required: false,
      oneOf: "value",
      description: "The tab selected at first, uncontrolled; the server HTML shows it.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      required: false,
      description: "Called when the user, or find-in-page, selects a tab.",
      vue: "@update:model-value",
    },
    {
      name: "orientation",
      type: '"horizontal" | "vertical"',
      required: false,
      defaultValue: '"horizontal"',
      description: "Left and Right, or Up and Down, move between tabs.",
    },
    {
      name: "activation",
      type: '"automatic" | "manual"',
      required: false,
      defaultValue: '"automatic"',
      description: "Arrow keys select the tab they focus, or only move focus.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-tabs>.",
    },
    {
      name: "List.children",
      type: "ReactNode",
      required: true,
      description: "The tabs.",
    },
    {
      name: "List.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of the tab list.",
    },
    {
      name: "List.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the visible heading that names the tab list.",
    },
    {
      name: "List.className",
      type: "string",
      required: false,
      description: "Class on the tab list.",
    },
    {
      name: "Tab.value",
      type: "string",
      required: true,
      description: "Pairs the tab with the Panel of the same value.",
    },
    {
      name: "Tab.children",
      type: "ReactNode",
      required: false,
      description: "The tab's text and name; with aria-label, such as for a count, aria-label names it.",
    },
    {
      name: "Tab.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      when: "without text",
      description: "Name of the tab, such as an icon-only one.",
    },
    {
      name: "Tab.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      when: "without text",
      description: "Id of the element that names the tab.",
    },
    {
      name: "Tab.disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Focusable, with aria-disabled, but never selected.",
    },
    {
      name: "Tab.className",
      type: "string",
      required: false,
      description: "Class on the tab <button>.",
    },
    {
      name: "Panel.value",
      type: "string",
      required: true,
      description: "The value of the tab that shows this panel.",
    },
    {
      name: "Panel.children",
      type: "ReactNode",
      required: true,
      description: "The panel's content.",
    },
    {
      name: "Panel.className",
      type: "string",
      required: false,
      description: "Class on the panel; put padding on an element inside it.",
    },
  ],
  parts: [
    { key: "Tabs", react: "Tabs", vue: "Tabs" },
    { key: "List", react: "Tabs.List", vue: "TabList", in: ["Tabs"] },
    {
      key: "Tab",
      react: "Tabs.Tab",
      vue: "Tab",
      in: ["List"],
      description: "A <button>; it sets its role, id, type, tabindex and aria-selected itself.",
    },
    { key: "Panel", react: "Tabs.Panel", vue: "TabPanel", in: ["Tabs"] },
  ],
  element: {
    tag: "artui-tabs",
    attributes: [
      {
        name: "value",
        type: "string",
        required: false,
        description: "The value of the selected tab, on load and on each change.",
      },
      {
        name: "orientation",
        type: '"horizontal" | "vertical"',
        required: false,
        defaultValue: '"horizontal"',
        description: "Left and Right, or Up and Down, move between tabs.",
      },
      {
        name: "activation",
        type: '"automatic" | "manual"',
        required: false,
        defaultValue: '"automatic"',
        description: "Arrow keys select the tab they focus, or only move focus.",
      },
    ],
    markup: [
      {
        element: '<div role="tablist">',
        placement: "first child",
        required: true,
        needsOneOf: ["aria-label", "aria-labelledby"],
        description: "The tab list; the element adds the role when missing.",
      },
      {
        element: "<button>",
        placement: "in the tab list",
        required: true,
        needs: ["value"],
        needsOneOf: ["text", "aria-label", "aria-labelledby"],
        description: "One tab; its value is unique. The element adds role, id and type.",
      },
      {
        element: "panel, such as <div>",
        placement: "direct child, after the list",
        required: true,
        needs: ["data-value"],
        description: "One per tab; the element adds role=\"tabpanel\" and aria-labelledby.",
      },
      {
        element: 'aria-selected="true"',
        placement: "on a tab",
        required: false,
        description: "Selects the tab at first, unless the host has value.",
      },
      {
        element: 'aria-disabled="true"',
        placement: "on a tab",
        required: false,
        description: "Focusable with the arrow keys, but never selected.",
      },
      {
        element: 'hidden="until-found"',
        placement: "on an unselected panel",
        required: false,
        description: "Keeps the page from shifting when the script runs; plain hidden for a disabled tab.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "Tabs are <button role=\"tab\"> in a role=\"tablist\", panels are role=\"tabpanel\". The element points each panel's aria-labelledby at its tab, and reports a tab without a panel or a panel without a tab.",
    },
    {
      wcag: "1.4.1",
      description:
        "The selected tab has an underline as well as a colour, drawn as a border on a pseudo-element, so it stays in forced colours and never changes the tab's size.",
    },
    {
      wcag: "2.1.1",
      description:
        "The arrow keys follow orientation and writing direction, and Home and End go to the first and last tab. Tabs are real buttons, so Enter and Space work with manual activation.",
    },
    {
      wcag: "2.4.3",
      description:
        "Only the selected tab is in the Tab order, so focus entering the tab list lands on it, also after manual activation moved focus. A panel with nothing focusable gets tabindex=\"0\", so its text comes next.",
    },
    {
      wcag: "2.4.7",
      description: "Tabs and focusable panels show var(--artui-focus-ring) on keyboard focus.",
    },
    {
      wcag: "2.5.8",
      description: "Tabs are at least 44px high.",
    },
    {
      wcag: "4.1.2",
      description:
        "The tab list needs an accessible name: a compile error in React and Vue, a development error everywhere. aria-selected follows the selection. A disabled tab gets aria-disabled, not disabled, so arrow keys still reach it and screen readers say it is unavailable.",
    },
  ],
  examples: [
    {
      name: "Uncontrolled",
      description:
        "defaultValue picks the tab the server HTML shows selected. Every panel is rendered; the others are hidden until selected or found with find-in-page.",
      code: `<Tabs defaultValue="profile">
  <Tabs.List aria-label="Account">
    <Tabs.Tab value="profile">Profile</Tabs.Tab>
    <Tabs.Tab value="security">Security</Tabs.Tab>
  </Tabs.List>
  <Tabs.Panel value="profile">…</Tabs.Panel>
  <Tabs.Panel value="security">…</Tabs.Panel>
</Tabs>`,
    },
    {
      name: "Controlled, in the URL",
      description:
        "value and onValueChange keep the tab in ?tab=. Selecting a tab changes the URL, so activation is manual: arrowing past a tab does not push a URL for it.",
      code: `const [tab, setTab] = useState(initialTab);

<Tabs
  value={tab}
  onValueChange={(next) => {
    setTab(next);
    history.replaceState(null, '', \`?tab=\${next}\`);
  }}
  activation="manual"
>
  …
</Tabs>`,
    },
    {
      name: "Count beside the label",
      description: "A tab may hold more than text, such as a count; it may not hold another control.",
      code: `<Tabs.Tab value="likes">
  Likes <span className="count">{likes.length}</span>
</Tabs.Tab>`,
    },
    {
      name: "Vue",
      description:
        "Import Tabs, TabList, Tab and TabPanel from their .vue files; tabs.vue imports the element. vue-tsc requires v-model or default-value, and aria-label or aria-labelledby on TabList.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Tab from '@/components/ui/vue/tab.vue';
import TabList from '@/components/ui/vue/tab-list.vue';
import TabPanel from '@/components/ui/vue/tab-panel.vue';
import Tabs from '@/components/ui/vue/tabs.vue';

const tab = ref('profile');
</script>

<template>
  <Tabs v-model="tab">
    <TabList aria-label="Account">
      <Tab value="profile">Profile</Tab>
      <Tab value="security">Security</Tab>
    </TabList>
    <TabPanel value="profile">…</TabPanel>
    <TabPanel value="security">…</TabPanel>
  </Tabs>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the tab list first, then one panel per tab, and import tabs-element.ts once. Mark the selected tab aria-selected=\"true\" and give every other panel hidden=\"until-found\", so nothing moves when the element upgrades. Host attributes: value, orientation and activation. Event: artui-change with detail.value.",
      code: `<artui-tabs>
  <div role="tablist" aria-label="Account">
    <button type="button" role="tab" value="profile" aria-selected="true">Profile</button>
    <button type="button" role="tab" value="security">Security</button>
  </div>
  <div role="tabpanel" data-value="profile">…</div>
  <div role="tabpanel" data-value="security" hidden="until-found">…</div>
</artui-tabs>`,
    },
  ],
  related: ["Accordion", "Nav"],
  donts: [
    {
      code: `<Tabs.List>
  <Tabs.Tab value="profile">Profile</Tabs.Tab>
</Tabs.List>`,
      reason:
        "A tab list without a name. A compile error in React and Vue; in every framework the element reports it in development (WCAG 4.1.2).",
    },
    {
      code: `<div role="tablist" aria-label="Sections">
  <a href="/profile">Profile</a>
  <a href="/billing">Billing</a>
</div>`,
      reason:
        "Links to other pages are navigation, not tabs: screen readers announce tabs that switch content in place. Use Nav and aria-current=\"page\". The element reports a link in the tab list.",
    },
    {
      code: `<Tabs.Tab value="inbox">
  Inbox <button type="button" aria-label="Close">×</button>
</Tabs.Tab>`,
      reason:
        "A control inside a tab. A tab is one control; the inner button is unreachable by keyboard and confuses screen readers. The element reports it.",
    },
    {
      code: `<Tabs defaultValue="all">
  <Tabs.List aria-label="Filter">…four tabs…</Tabs.List>
  <Tabs.Panel value="all">{filtered}</Tabs.Panel>
</Tabs>`,
      reason:
        "Several tabs sharing one panel. Each tab needs its own panel, so the element can hide the others and name each panel after its tab; the element reports a tab without a panel. For a filter over one list, use a group of toggle buttons or radios instead.",
    },
  ],
};
