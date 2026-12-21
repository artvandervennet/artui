import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Breadcrumb",
  description:
    "The <artui-breadcrumb> custom element wraps a named <nav> holding an <ol> of links, from the home page to the current one. Its CSS draws the separators so screen readers never read them, and with collapse shows only the parent page's link on narrow screens. The element gives the last link aria-current=\"page\" when no link has it. In React and Vue a trail without a name, or named \"Navigation\", and an item without href or text are compile errors; in development the element reports a <ul>, a trail of one item, a <button> item, typed separators and aria-current on another item than the last.",
  status: "beta",
  files: ["breadcrumb-element.ts", "breadcrumb.css"],
  frameworks: {
    react: { files: ["react/breadcrumb.tsx"], registryDependencies: ["lib/use-required-context.ts"] },
    vue: {
      files: ["vue/breadcrumb-item.vue", "vue/breadcrumb.vue"],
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
    "lib/wcag.ts",
  ],
  props: [
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The items, from the home page to this one.",
      vue: "default slot",
    },
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of the landmark, such as \"Breadcrumb\"; not \"Navigation\".",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the landmark.",
    },
    {
      name: "collapse",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Below 40rem, shows only the link to the parent page.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-breadcrumb>.",
      vue: "class",
    },
    {
      name: "Item.href",
      type: "string",
      required: true,
      description: "The address of the step's page.",
    },
    {
      name: "Item.children",
      type: "AccessibleText",
      required: true,
      description: "The page's name, the link text.",
      vue: "label",
    },
    {
      name: "Item.current",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "The page the reader is on: the last item. Left out, the last item is marked.",
    },
    {
      name: "Item.className",
      type: "string",
      required: false,
      description: "Class on the <li>.",
      vue: "class",
    },
  ],
  parts: [
    { key: "Breadcrumb", react: "Breadcrumb", vue: "Breadcrumb" },
    {
      key: "Item",
      react: "Breadcrumb.Item",
      vue: "BreadcrumbItem",
      in: ["Breadcrumb"],
      description: "One step: an <li> holding a link.",
    },
  ],
  element: {
    tag: "artui-breadcrumb",
    attributes: [
      {
        name: "collapse",
        type: "boolean",
        required: false,
        description: "Below 40rem, shows only the link to the parent page.",
      },
    ],
    markup: [
      {
        element: "<nav>",
        placement: "direct child",
        required: true,
        needsOneOf: ["aria-label", "aria-labelledby"],
        description: "The landmark; its name is not \"Navigation\".",
      },
      {
        element: "<ol>",
        placement: "direct child of the <nav>",
        required: true,
        description: "The steps in order, at least two; not a <ul>.",
      },
      {
        element: "<li><a href>",
        placement: "in the <ol>",
        required: true,
        needs: ["text"],
        description: "One link per item and nothing else: no separators.",
      },
      {
        element: "aria-current=\"page\"",
        placement: "on the last <a>",
        required: false,
        description: "The page the reader is on; the element sets it when no link has it.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "A <nav> landmark with an ordered list: screen readers say how many steps there are and which one is current. The separators are CSS content with empty alternative text, so they are never read; the element reports separators typed into the markup.",
    },
    {
      wcag: "1.4.1",
      description: "Links are underlined, not only coloured; the current page is bold and not underlined.",
    },
    {
      wcag: "2.4.8",
      description: "The trail shows where the page sits in the site.",
    },
    {
      wcag: "2.5.8",
      description: "Every link is at least 44px tall.",
    },
    {
      wcag: "4.1.2",
      description:
        "The current page's link carries aria-current=\"page\". React and Vue require a name for the landmark and reject an empty one and \"Navigation\"; the element reports a nameless nav and aria-current on an item that is not the last.",
    },
  ],
  examples: [
    {
      name: "A trail",
      description: "From the home page to the current page, which is the last item.",
      code: `<Breadcrumb aria-label="Breadcrumb">
  <Breadcrumb.Item href="/">Home</Breadcrumb.Item>
  <Breadcrumb.Item href="/guides">Guides</Breadcrumb.Item>
  <Breadcrumb.Item href="/guides/paint" current>Paint</Breadcrumb.Item>
</Breadcrumb>`,
    },
    {
      name: "Collapsed on narrow screens",
      description: "collapse shows only the link to the parent page below 40rem, after an arrow back.",
      code: `<Breadcrumb aria-label="Breadcrumb" collapse>…</Breadcrumb>`,
    },
    {
      name: "Vue",
      description:
        "Import Breadcrumb and BreadcrumbItem from their .vue files. An item takes its text as label. vue-tsc rejects a Breadcrumb without aria-label or aria-labelledby, and an item without href or label.",
      code: `<script setup lang="ts">
import Breadcrumb from '@/components/ui/vue/breadcrumb.vue';
import BreadcrumbItem from '@/components/ui/vue/breadcrumb-item.vue';
</script>

<template>
  <Breadcrumb aria-label="Breadcrumb">
    <BreadcrumbItem href="/" label="Home" />
    <BreadcrumbItem href="/guides/paint" label="Paint" current />
  </Breadcrumb>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the <nav> and <ol> yourself and import breadcrumb-element.ts once. The same markup works in Svelte and Angular templates. Host attribute: collapse.",
      code: `<artui-breadcrumb>
  <nav aria-label="Breadcrumb">
    <ol>
      <li><a href="/">Home</a></li>
      <li><a href="/guides">Guides</a></li>
      <li><a href="/guides/paint" aria-current="page">Paint</a></li>
    </ol>
  </nav>
</artui-breadcrumb>`,
    },
  ],
  related: ["Nav", "SkipLink"],
  donts: [
    {
      code: `<li><a href="/">Home</a> / </li>`,
      reason:
        "A typed separator: screen readers read \"slash\" between the steps. The CSS draws the separators; the element reports typed ones in development (WCAG 1.3.1).",
    },
    {
      code: `<Breadcrumb aria-label="Breadcrumb">
  <Breadcrumb.Item href="/">Home</Breadcrumb.Item>
  <Breadcrumb.Item href="/guides">Guides</Breadcrumb.Item>
</Breadcrumb>`,
      reason:
        "A trail that ends at the parent page, as GOV.UK's does. The last item is the current page here: the element would mark Guides as the page the reader is on. End the trail with the current page.",
    },
  ],
};
