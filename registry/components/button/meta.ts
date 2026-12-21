import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Button",
  description:
    "The <artui-button> custom element wraps one native <button> and rules out the common mistakes: it adds type=\"button\" when type is left out, so a button in a form never submits by accident, and hides the icons inside from screen readers. pending keeps the button focusable and its size, marks it aria-disabled, ignores every press, shows a spinner that slows down under reduced motion, and says pendingLabel once in a status message when the author sets one. A disabled button can stay in the tab order with focusableWhenDisabled. In React and Vue a button without a name and an aria-label next to text are compile errors, and so is a placeholder name such as \"icon\" in aria-label or Vue's label (React text children are typed string, so there the element reports it); in development the element reports a missing name, a link or role=\"button\" in place of the button and a control inside it in every framework.",
  status: "beta",
  files: ["button-element.ts", "button.css"],
  frameworks: {
    react: {
      files: ["react/button.tsx"],
      registryDependencies: ["lib/class-name.ts"],
    },
    vue: {
      files: ["vue/button.vue"],
    },
  },
  registryDependencies: [
    "lib/a11y-types.ts",
    "lib/accessible-name.ts",
    "lib/artui-element.ts",
    "lib/dev-report.css",
    "lib/dev-report.ts",
    "lib/dom.ts",
    "lib/live-region.ts",
    "lib/shadow.ts",
    "lib/visually-hidden.ts",
    "lib/wcag.ts",
  ],
  props: [
    {
      name: "children",
      type: "ButtonText",
      required: false,
      oneOf: "name",
      description: "The button's text and name.",
      vue: "label",
    },
    {
      name: "aria-label",
      type: "ButtonText",
      required: false,
      oneOf: "name",
      description: "Name of an icon button.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names an icon button.",
    },
    {
      name: "icon",
      type: "ReactNode",
      required: true,
      when: "without text",
      description: "Decorative icon before the text, hidden from screen readers.",
      only: "react",
    },
    {
      name: "icon slot",
      type: "slot",
      required: false,
      description: "Decorative icon before the text, hidden from screen readers; give one when the button has no label.",
      only: "vue",
    },
    {
      name: "type",
      type: "\"button\" | \"submit\" | \"reset\"",
      required: false,
      defaultValue: "\"button\"",
      description: "What a press does in a form; by default nothing.",
    },
    {
      name: "pending",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "The app is busy: a spinner shows, presses are ignored, focus stays.",
    },
    {
      name: "pendingLabel",
      type: "AccessibleText",
      required: false,
      description: "Said once when pending begins; without it nothing is said.",
    },
    {
      name: "disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Native disabled: the button leaves the tab order.",
    },
    {
      name: "focusableWhenDisabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "With disabled: aria-disabled instead, so the button stays reachable and can say why.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the <button>; other button attributes go there too.",
      vue: "class",
    },
  ],
  parts: [{ key: "Button", react: "Button", vue: "Button" }],
  element: {
    tag: "artui-button",
    attributes: [
      {
        name: "pending",
        type: "boolean",
        required: false,
        description: "The app is busy: aria-disabled, a spinner, presses ignored. Also a property.",
      },
      {
        name: "pending-label",
        type: "string",
        required: false,
        description: "Said once when pending begins; without it nothing is said.",
      },
    ],
    markup: [
      {
        element: "<button>",
        placement: "direct child, the only one",
        required: true,
        needsOneOf: ["text", "aria-label", "aria-labelledby"],
        description: "The button. The element adds type=\"button\" when type is left out.",
      },
      {
        element: "aria-disabled=\"true\"",
        placement: "on the <button>",
        required: false,
        description: "Disabled but focusable: the element ignores every press.",
      },
      {
        element: "<svg>",
        placement: "in the <button>",
        required: false,
        description: "An icon; the element hides it from screen readers.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "4.1.2",
      description:
        "A native <button> with a name from its text, aria-label or aria-labelledby, never two. Icons inside are hidden. In development the element reports a missing or placeholder name, a link or role=\"button\" in place of the button, and a control inside it.",
    },
    {
      wcag: "2.5.3",
      description: "Visible text and aria-label never sit on one button, so speech users can say what they see.",
    },
    {
      wcag: "4.1.3",
      description: "With a pending label, it is said once in a polite status message when pending begins, without moving focus. Without one nothing is said: a plain \"Loading\" on every press is noise.",
    },
    {
      wcag: "2.1.1",
      description:
        "Tab reaches it and Enter and Space press it. While pending or focusable-when-disabled it stays in the tab order and ignores presses, so focus is never lost.",
    },
    {
      wcag: "2.4.7",
      description: "A 2px focus ring in the accent colour, offset from the edge; CanvasText in forced colours.",
    },
    {
      wcag: "2.5.8",
      description: "The default style gives the button at least 44×44px.",
    },
    {
      wcag: "2.3.3",
      description: "Under reduced motion the spinner turns four times slower instead of stopping, so it still says work goes on.",
    },
  ],
  examples: [
    {
      name: "Icon button",
      description: "An icon and no text: aria-label names it; leaving the name out is a compile error.",
      code: `<Button aria-label="Delete list" icon={<TrashIcon />} onClick={remove} />`,
    },
    {
      name: "Pending",
      description: "While the app saves, the button keeps focus and its size, ignores presses and says \"Saving draft\" once.",
      code: `<Button type="submit" pending={isSaving} pendingLabel="Saving draft">Save</Button>`,
    },
    {
      name: "Disabled but focusable",
      description: "The button stays in the tab order and describes why it cannot be pressed.",
      code: `<Button disabled focusableWhenDisabled aria-describedby="publish-why">Publish</Button>
<p id="publish-why">Add a title first.</p>`,
    },
    {
      name: "Vue",
      description: "Import Button from button.vue; the label prop is the text. The icon slot is decorative.",
      code: `<script setup lang="ts">
import Button from '@/components/ui/vue/button.vue';
</script>

<template>
  <Button label="Save" type="submit" :pending="saving" />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the button yourself and import button-element.ts once in your bundle. The same markup works in Svelte and Angular templates.",
      code: `<artui-button>
  <button type="button">Save</button>
</artui-button>`,
    },
  ],
  related: ["Toggle", "Tooltip", "Share"],
  donts: [
    {
      code: `<Button aria-label="Delete" icon={<TrashIcon />}>Delete</Button>`,
      reason: "aria-label replaces the visible text for screen readers. Keep one name. A compile error in React and Vue.",
    },
    {
      code: `<artui-button>
  <a href="/lists/new">New list</a>
</artui-button>`,
      reason:
        "A link that looks like a button is styling: style the <a> and leave <artui-button> out. In development the element reports it.",
    },
    {
      code: `<Button aria-pressed={isBold}>Bold</Button>`,
      reason: "A button with a pressed state is a toggle button. Use Toggle.",
    },
  ],
};
