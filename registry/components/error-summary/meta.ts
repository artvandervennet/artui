import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "ErrorSummary",
  description:
    "The <artui-error-summary> custom element is a box at the top of a form that lists every error after a failed submit, each a link that moves focus to its field. It collects the invalid controls of its form in form order (aria-invalid=\"true\", artui hosts with data-invalid, and controls the browser's own check rejected) with the message shown next to each, prefixed with the field's name when the message does not say which field it is about, and then takes focus so screen readers read the heading and the list. Errors a server found can be written in the markup as links instead; they work without script, and the summary takes focus when they appear. CSS hides the box while the list is empty. In React and Vue a missing or placeholder heading and a link that is not a fragment are compile errors; in development the element reports a missing heading or list, a summary without a form and a link to an id that does not exist, and warns when the summary comes after the fields.",
  status: "beta",
  files: ["error-summary-element.ts", "error-summary.css"],
  frameworks: {
    react: { files: ["react/error-summary.tsx"] },
    vue: { files: ["vue/error-summary.vue"] },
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
      name: "heading",
      type: "AccessibleText",
      required: true,
      description: "What happened, such as \"There is a problem\".",
    },
    {
      name: "headingLevel",
      type: "1 | 2 | 3 | 4 | 5 | 6",
      required: false,
      defaultValue: "2",
      description: "The heading's level.",
    },
    {
      name: "for",
      type: "string",
      required: false,
      description: "Id of the form whose errors it lists, when the summary is not inside it.",
    },
    {
      name: "errors",
      type: "{ href: `#${string}`; message: string }[]",
      required: false,
      description: "Errors your server found, each a link to the field's control. Without them the summary collects the form's errors.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the host.",
      vue: "class",
    },
  ],
  parts: [{ key: "ErrorSummary", react: "ErrorSummary", vue: "ErrorSummary" }],
  element: {
    tag: "artui-error-summary",
    attributes: [
      {
        name: "for",
        type: "string",
        required: false,
        description: "Id of the form whose errors it lists; without it, the form the summary is in.",
      },
    ],
    markup: [
      {
        element: "<h2>",
        placement: "first child",
        required: true,
        needs: ["text"],
        description: "What happened, such as \"There is a problem\". Any level from <h1> to <h6>.",
      },
      {
        element: "<ul>",
        placement: "after the heading",
        required: true,
        description: "Empty, or with the errors your server found; the element adds the ones it collects.",
      },
      {
        element: "<li><a href=\"#…\">",
        placement: "in <ul>",
        required: false,
        needs: ["text"],
        description: "One error: the id of the field's control and the message shown next to it.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.2",
      description: "The summary comes before the fields it lists, so it is read first; the element warns when it comes after them.",
    },
    {
      wcag: "1.4.1",
      description: "The box has a thicker edge at its start and a mark before the heading, and the heading says in words that something is wrong.",
    },
    {
      wcag: "2.4.3",
      description:
        "After a failed submit the summary takes focus, with tabindex=\"-1\" until focus leaves it, so screen readers read the heading and the list. A link moves focus to its field and scrolls its label or legend into view.",
    },
    {
      wcag: "2.4.4",
      description:
        "Each link is the message shown next to its field. A message that does not name the field, such as \"Enter a value\", gets the field's name in front.",
    },
    {
      wcag: "2.5.8",
      description: "Each link is at least 24px tall, and 44px on touch screens.",
    },
    {
      wcag: "3.3.1",
      description:
        "Every error of the form is listed in one place, in form order, each linked to its field. A group of radios or checkboxes is one item, named by its legend.",
    },
  ],
  examples: [
    {
      name: "With artui fields",
      description: "Put the summary at the top of the form. After a failed submit it lists the fields' errors and takes focus.",
      code: `<form noValidate onSubmit={handleSubmit}>
  <ErrorSummary heading="There is a problem" />
  <Field label="Email address" validate messages={{ valueMissing: 'Enter your email address' }}>
    <input type="email" name="email" autoComplete="email" required />
  </Field>
  <button type="submit">Continue</button>
</form>`,
    },
    {
      name: "Errors from the server",
      description: "Pass the errors your server found. The summary takes focus when they arrive.",
      code: `<ErrorSummary heading="There is a problem" errors={[{ href: '#email', message: 'Enter your email address' }]} />`,
    },
    {
      name: "Vue",
      description: "Import ErrorSummary from error-summary.vue. vue-tsc rejects a missing or empty heading.",
      code: `<script setup lang="ts">
import ErrorSummary from '@/components/ui/vue/error-summary.vue';
</script>

<template>
  <form novalidate>
    <ErrorSummary heading="There is a problem" />
    …
  </form>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the heading and an empty list at the top of the form and import error-summary-element.ts once. The same markup works in Svelte and Angular.",
      code: `<form novalidate>
  <artui-error-summary>
    <h2>There is a problem</h2>
    <ul></ul>
  </artui-error-summary>
  …
</form>`,
    },
  ],
  related: ["Field", "OptionGroup"],
  donts: [
    {
      code: `<form>
  <Field label="Email address">…</Field>
  <ErrorSummary heading="There is a problem" />
</form>`,
      reason: "After the fields, a screen reader reaches the list of what is wrong last. Put it at the top; the element warns in development.",
    },
    {
      code: `<ErrorSummary heading="" />`,
      reason: "No heading. A compile error in React and Vue; the element reports a summary that does not start with a heading.",
    },
  ],
};
