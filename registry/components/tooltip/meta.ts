import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Tooltip",
  description:
    "The <artui-tooltip> custom element wraps one control and a <span role=\"tooltip\"> of plain text that either names the control (kind=\"label\", for an icon button) or describes it (kind=\"description\"), wired with aria-labelledby or aria-describedby, so screen readers get the text whether or not it shows. The text is a manual popover in the top layer, placed above the control with CSS anchor positioning. It opens when the pointer rests on the control and at once on keyboard focus, stays while the pointer is on the control or the text, closes on Escape without moving focus and when the control is pressed, and never opens on touch. In React and Vue the kind is required and the text is a string that is not empty or a placeholder; in development the element reports a missing kind, a control that cannot take focus or is disabled, links or buttons in the tooltip, and a name that clashes with the kind.",
  status: "beta",
  files: ["tooltip-element.ts", "tooltip.css"],
  frameworks: {
    react: { files: ["react/tooltip.tsx"], registryDependencies: ["lib/class-name.ts"] },
    vue: { files: ["vue/tooltip.vue"] },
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
      name: "kind",
      type: "\"label\" | \"description\"",
      required: true,
      description: "\"label\": the text is the control's name; \"description\": it adds to a name the control has.",
    },
    {
      name: "text",
      type: "AccessibleText",
      required: true,
      description: "The tooltip: plain text, not empty or a placeholder word.",
    },
    {
      name: "children",
      type: "ReactElement",
      required: true,
      description: "The one control: a button, a link, a field, or a component that renders one.",
      vue: "default slot",
      vueType: "one element or component",
    },
    {
      name: "id",
      type: "string",
      required: false,
      description: "Id of the tooltip; generated when left out.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the tooltip.",
      vue: "class",
    },
  ],
  parts: [{ key: "Tooltip", react: "Tooltip", vue: "Tooltip" }],
  element: {
    tag: "artui-tooltip",
    attributes: [
      {
        name: "kind",
        type: "\"label\" | \"description\"",
        required: true,
        description: "\"label\": the text is the control's name; \"description\": it adds to a name the control has.",
      },
    ],
    markup: [
      {
        element: "the control",
        placement: "first child",
        required: true,
        needs: ["focusable", "not disabled"],
        description: "A button, link or field, or an element with one inside, such as <artui-button>. aria-disabled instead of disabled.",
      },
      {
        element: "<span role=\"tooltip\">",
        placement: "direct child, after the control",
        required: true,
        needs: ["text"],
        description: "The text, nothing interactive. Write id and popover=\"manual\" so it is hidden before the script runs.",
      },
      {
        element: "aria-labelledby or aria-describedby",
        placement: "on the control",
        required: false,
        description: "The tooltip's id, by kind. Write it so the name or description is there before the script runs.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The text is the control's name through aria-labelledby, or its description through aria-describedby, so screen readers get it whether or not it shows. The React and Vue layers render both in the server HTML.",
    },
    {
      wcag: "1.4.13",
      description:
        "The tooltip stays while the pointer moves onto it and while the control has focus or the pointer, closes on Escape without moving focus, and only then. A browser without CSS anchor positioning shows it in the middle of the window, where the pointer cannot reach it. The element reports a disabled control, which gets no hover or focus, and a title, which the browser would show as a second tooltip.",
    },
    {
      wcag: "2.1.1",
      description:
        "Keyboard focus opens the tooltip at once, as hover does after a short rest. The element reports a control that cannot take focus and a tooltip with links or buttons, which nobody can reach.",
    },
    {
      wcag: "3.3.2",
      description: "A field cannot be named by a tooltip: the element asks for a visible label and kind=\"description\".",
    },
    {
      wcag: "4.1.2",
      description:
        "kind=\"label\" on a control with text, aria-label or another aria-labelledby, and kind=\"description\" on a control without a name, are reported. In React and Vue the kind is required and the text cannot be empty.",
    },
  ],
  examples: [
    {
      name: "Name an icon button",
      description: "kind=\"label\" makes the text the button's name. Hide the icon with aria-hidden=\"true\".",
      code: `<Tooltip kind="label" text="Bold">
  <button type="button"><BoldIcon aria-hidden="true" /></button>
</Tooltip>`,
    },
    {
      name: "Describe a named button",
      description: "kind=\"description\" adds the text after the name. Screen readers may skip descriptions, so put nothing in it the user needs.",
      code: `<Tooltip kind="description" text="Saves without publishing">
  <button type="button">Save draft</button>
</Tooltip>`,
    },
    {
      name: "Vue",
      description: "Import Tooltip from tooltip.vue and put the control in the default slot. vue-tsc rejects a Tooltip without a kind or with an empty text.",
      code: `<script setup lang="ts">
import Tooltip from '@/components/ui/vue/tooltip.vue';
</script>

<template>
  <Tooltip kind="label" text="Bold">
    <button type="button"><BoldIcon aria-hidden="true" /></button>
  </Tooltip>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the control and the text yourself and import tooltip-element.ts once in your bundle. The same markup works in Svelte and Angular.",
      code: `<artui-tooltip kind="label">
  <button type="button" aria-labelledby="bold-tip"><svg aria-hidden="true">…</svg></button>
  <span id="bold-tip" role="tooltip" popover="manual">Bold</span>
</artui-tooltip>`,
    },
  ],
  related: ["Popover", "Button"],
  donts: [
    {
      code: `<Tooltip kind="description" text="Saves a draft">
  <button type="button" disabled>Save</button>
</Tooltip>`,
      reason:
        "A disabled button gets no hover or focus, so its tooltip never shows. Use aria-disabled=\"true\" and ignore presses. In development the element reports it.",
    },
    {
      code: `<artui-tooltip kind="description">
  <button type="button">Save</button>
  <span role="tooltip">Saved drafts are kept 30 days. <a href="/help">Learn more</a></span>
</artui-tooltip>`,
      reason:
        "A link in a tooltip: it closes when the pointer or focus leaves, so nobody can use the link. Use a Popover. In development the element reports it.",
    },
    {
      code: `<Tooltip kind="label" text="Card number">
  <input name="card" />
</Tooltip>`,
      reason: "A field named only on hover. Give it a visible label; a tooltip can describe it. In development the element reports it.",
    },
  ],
};
