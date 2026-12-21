import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Accordion",
  description:
    "The <artui-accordion> custom element turns headings and panels into an accordion. Each item is a real heading with a button inside it, followed by its panel, so screen reader users can move between items by heading. The button runs the --toggle command on its panel. The element hides closed panels with hidden=\"until-found\", so find-in-page still finds their text, and keeps aria-expanded on each button in step. It adds single- and multi-expand modes and disabled items. The arrow keys stay with the browser, which scrolls the page with them. In React and Vue a missing heading level is a compile error, and React also rejects a trigger without a name; in development the element reports broken markup in every framework.",
  status: "stable",
  files: ["accordion-element.ts", "accordion.css"],
  frameworks: {
    react: { files: ["react/accordion.tsx"], registryDependencies: ["lib/use-element-event.ts", "lib/use-required-context.ts"] },
    vue: {
      files: ["vue/accordion-header.vue", "vue/accordion-item.vue", "vue/accordion-panel.vue", "vue/accordion-trigger.vue", "vue/accordion.vue"],
      registryDependencies: ["lib/vue/use-required-inject.ts"],
    },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom.ts", "lib/dom-types.ts", "lib/wcag.ts"],
  props: [
    {
      name: "headingLevel",
      type: "2 | 3 | 4 | 5 | 6",
      required: true,
      description: "Level of the heading every Header renders.",
    },
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The items.",
    },
    {
      name: "type",
      type: '"single" | "multiple"',
      required: false,
      defaultValue: '"single"',
      description: "At most one open item, or any number.",
    },
    {
      name: "value",
      type: "string | string[]",
      required: false,
      description: "The open items' values, controlled; an array with type=\"multiple\".",
      vue: "v-model",
    },
    {
      name: "defaultValue",
      type: "string | string[]",
      required: false,
      description: "The items open at first, also in the server HTML.",
    },
    {
      name: "onValueChange",
      type: "(value: string | string[]) => void",
      required: false,
      description: "Called when the user opens or closes an item.",
      vue: "@update:model-value",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-accordion>.",
    },
    {
      name: "Item.value",
      type: "string",
      required: true,
      description: "Unique value without spaces, written as data-value on the panel.",
    },
    {
      name: "Item.children",
      type: "ReactNode",
      required: true,
      description: "One Header and one Panel.",
    },
    {
      name: "Item.disabled",
      type: "boolean",
      required: false,
      description: "The item cannot open or close; its button stays focusable.",
    },
    {
      name: "Item.className",
      type: "string",
      required: false,
      description: "Class on the item's heading and its panel.",
    },
    {
      name: "Header.children",
      type: "ReactNode",
      required: true,
      description: "One Trigger.",
    },
    {
      name: "Header.className",
      type: "string",
      required: false,
      description: "Class on the heading.",
    },
    {
      name: "Trigger.children",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "The title text.",
    },
    {
      name: "Trigger.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name without visible text.",
    },
    {
      name: "Trigger.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the button.",
    },
    {
      name: "Trigger.className",
      type: "string",
      required: false,
      description: "Class on the <button>.",
    },
    {
      name: "Panel.children",
      type: "ReactNode",
      required: true,
      description: "Content shown while the item is open.",
    },
    {
      name: "Panel.className",
      type: "string",
      required: false,
      description: "Class on the panel <div>.",
    },
  ],
  parts: [
    { key: "Accordion", react: "Accordion", vue: "Accordion" },
    {
      key: "Item",
      react: "Accordion.Item",
      vue: "AccordionItem",
      in: ["Accordion"],
      description: "One item. Renders no element: its heading and panel sit directly in the accordion.",
    },
    { key: "Header", react: "Accordion.Header", vue: "AccordionHeader", in: ["Item"] },
    {
      key: "Trigger",
      react: "Accordion.Trigger",
      vue: "AccordionTrigger",
      in: ["Header"],
      description: "The <button> that opens and closes the item. It sets type, command, commandfor and aria-expanded itself.",
    },
    { key: "Panel", react: "Accordion.Panel", vue: "AccordionPanel", in: ["Item"] },
  ],
  element: {
    tag: "artui-accordion",
    attributes: [
      {
        name: "type",
        type: '"single" | "multiple"',
        required: false,
        defaultValue: '"single"',
        description: "At most one open item, or any number.",
      },
      {
        name: "value",
        type: "string",
        required: false,
        description: "Space-separated data-values of the items to open, on load and on each change.",
      },
    ],
    markup: [
      {
        element: "<h2> to <h6>",
        placement: "direct child",
        required: true,
        description: "The item's heading, holding its button; one level for every item.",
      },
      {
        element: "<button>",
        placement: "in the heading",
        required: true,
        needs: ['type="button"', "commandfor", 'command="--toggle"', "text"],
        description: "Opens and closes the panel its commandfor names.",
      },
      {
        element: "panel, such as <div>",
        placement: "right after the heading",
        required: true,
        needs: ["id", "data-value"],
        description: "The item's content; data-value is unique and has no spaces.",
      },
      {
        element: 'aria-expanded="true"',
        placement: "on the <button>",
        required: false,
        description: "Opens the item at first, unless the host has value.",
      },
      {
        element: 'aria-disabled="true"',
        placement: "on the <button>",
        required: false,
        description: "Disables the item; the button stays in the Tab order.",
      },
      {
        element: 'hidden="until-found"',
        placement: "on a closed panel",
        required: false,
        description: "Keeps the page from shifting when the script runs.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "Each title is a real heading with the button inside, and the panel follows it. Not <details>: JAWS and TalkBack drop a heading inside <summary>.",
    },
    {
      wcag: "2.1.1",
      description:
        "Triggers are native buttons: Enter and Space toggle, Tab moves on. Arrow keys stay with the browser, which scrolls long panels.",
    },
    {
      wcag: "2.4.3",
      description:
        "Opening an item leaves focus on its button; the panel comes next in reading order.",
    },
    {
      wcag: "2.4.7",
      description:
        "A focused button shows an outline, so it stays visible in forced colours.",
    },
    {
      wcag: "2.5.5",
      description:
        "Each button is at least 44px tall and spans the full width of the accordion.",
    },
    {
      wcag: "2.4.10",
      description:
        "React and Vue require a heading level from 2 to 6. The element reports mixed levels and buttons outside a heading.",
    },
    {
      wcag: "4.1.2",
      description:
        "Buttons carry aria-expanded, or aria-disabled=\"true\" and stay focusable. React rejects a trigger with no name or two; the element reports empty and placeholder names.",
    },
  ],
  examples: [
    {
      name: "Basic single-expand",
      description: "Uncontrolled accordion where at most one item is open.",
      code: `<Accordion headingLevel={3}>
  <Accordion.Item value="intro">
    <Accordion.Header>
      <Accordion.Trigger>Introduction</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel>
      <p>Welcome to the FAQ section.</p>
    </Accordion.Panel>
  </Accordion.Item>
  <Accordion.Item value="usage">
    <Accordion.Header>
      <Accordion.Trigger>How do I use this?</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel>
      <p>Click any item title to open it.</p>
    </Accordion.Panel>
  </Accordion.Item>
</Accordion>`,
    },
    {
      name: "Multi-expand",
      description: "Multiple items can be open simultaneously.",
      code: `<Accordion type="multiple" headingLevel={3}>
  <Accordion.Item value="a">
    <Accordion.Header>
      <Accordion.Trigger>Feature A</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel>Details about Feature A.</Accordion.Panel>
  </Accordion.Item>
  <Accordion.Item value="b">
    <Accordion.Header>
      <Accordion.Trigger>Feature B</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel>Details about Feature B.</Accordion.Panel>
  </Accordion.Item>
</Accordion>`,
    },
    {
      name: "Controlled",
      description: "Open state managed by external state.",
      code: `const [open, setOpen] = useState('');

<Accordion type="single" value={open} onValueChange={setOpen} headingLevel={3}>
  <Accordion.Item value="a">
    <Accordion.Header>
      <Accordion.Trigger>Section A</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel>Content A</Accordion.Panel>
  </Accordion.Item>
</Accordion>`,
    },
    {
      name: "With disabled item",
      description: "A disabled item cannot be opened. It stays in the Tab order, and screen readers announce it as unavailable.",
      code: `<Accordion headingLevel={3}>
  <Accordion.Item value="a">
    <Accordion.Header>
      <Accordion.Trigger>Active section</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel>Content</Accordion.Panel>
  </Accordion.Item>
  <Accordion.Item value="b" disabled>
    <Accordion.Header>
      <Accordion.Trigger>Locked section</Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel>Unavailable content</Accordion.Panel>
  </Accordion.Item>
</Accordion>`,
    },
    {
      name: "Vue",
      description:
        "Import the five parts from the Vue layer files the CLI writes, one file per part; accordion.vue imports the element. Bind the open items with v-model: a string, or a string[] with type=\"multiple\". vue-tsc rejects a missing or out-of-range heading-level and a list in single mode. No isCustomElement setting is needed.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Accordion from '@/components/ui/vue/accordion.vue';
import AccordionHeader from '@/components/ui/vue/accordion-header.vue';
import AccordionItem from '@/components/ui/vue/accordion-item.vue';
import AccordionPanel from '@/components/ui/vue/accordion-panel.vue';
import AccordionTrigger from '@/components/ui/vue/accordion-trigger.vue';

const open = ref('shipping');
</script>

<template>
  <Accordion v-model="open" :heading-level="3">
    <AccordionItem value="shipping">
      <AccordionHeader>
        <AccordionTrigger>Shipping and delivery</AccordionTrigger>
      </AccordionHeader>
      <AccordionPanel>
        <p>Orders ship within 2 business days.</p>
      </AccordionPanel>
    </AccordionItem>
    <AccordionItem value="returns">
      <AccordionHeader>
        <AccordionTrigger>Returns and refunds</AccordionTrigger>
      </AccordionHeader>
      <AccordionPanel>
        <p>Return any item within 30 days of delivery for a full refund.</p>
      </AccordionPanel>
    </AccordionItem>
  </Accordion>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the headings and panels yourself and import accordion-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Host attributes: type (single or multiple, default single) and value (space-separated data-values to open). Each item is a heading holding a <button type=\"button\" commandfor=\"panel-id\" command=\"--toggle\">, followed by the panel, which needs an id and a data-value (unique, no spaces). aria-expanded=\"true\" on a button opens its item from the start; aria-disabled=\"true\" disables it. Every other item closes when the script runs. The host fires artui-change with detail.value (the open data-values) when the user opens or closes an item.",
      code: `<artui-accordion>
  <h3>
    <button type="button" commandfor="shipping-panel" command="--toggle" aria-expanded="true">Shipping and delivery</button>
  </h3>
  <div id="shipping-panel" data-value="shipping">
    <p>Orders ship within 2 business days.</p>
  </div>
  <h3>
    <button type="button" commandfor="returns-panel" command="--toggle">Returns and refunds</button>
  </h3>
  <div id="returns-panel" data-value="returns" hidden="until-found">
    <p>Return any item within 30 days of delivery for a full refund.</p>
  </div>
</artui-accordion>`,
    },
  ],
  related: ["Dialog", "DropdownMenu"],
  donts: [
    {
      code: `<Accordion.Trigger>{""}</Accordion.Trigger>`,
      reason:
        "An empty button has no accessible name. This compiles; in development the element reports it.",
    },
    {
      code: `<Accordion.Trigger>image</Accordion.Trigger>`,
      reason:
        "Placeholder text such as 'image' does not say what the item holds. This compiles; in development the element reports it.",
    },
    {
      code: `<Accordion.Item value="a"><Accordion.Panel>Panel only</Accordion.Panel></Accordion.Item>`,
      reason:
        "Without Accordion.Header the panel has no heading before it. In development the element reports it.",
    },
    {
      code: `<artui-accordion>
  <details data-value="shipping">
    <summary><h3>Shipping and delivery</h3></summary>
    <div><p>Orders ship within 2 business days.</p></div>
  </details>
</artui-accordion>`,
      reason:
        "JAWS and TalkBack expose a <summary> as a button and drop the heading inside it, so their users cannot move between items by heading. Write a heading with a button inside, followed by the panel. In development the element reports <details> items.",
    },
    {
      code: `<artui-accordion>
  <button type="button" commandfor="shipping-panel" command="--toggle">Shipping and delivery</button>
  <div id="shipping-panel" data-value="shipping"><p>Orders ship within 2 business days.</p></div>
</artui-accordion>`,
      reason:
        "Without a heading the item is missing from the page outline. Put the button inside an <h3>, or the level that fits the page. In development the element reports it.",
    },
    {
      code: `<artui-accordion></artui-accordion>`,
      reason:
        "An accordion without items. In development the element reports it.",
    },
  ],
};
