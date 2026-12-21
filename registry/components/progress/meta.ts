import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Progress",
  description:
    "The <artui-progress> custom element wraps one native <progress>: how far a task is, such as an upload, a save or a load in steps, or a task still under way with no value. The <progress> is the progress bar to browsers and screen readers with or without script. The element gives it a visible value text, such as \"3 of 8 files\", as aria-valuetext, marks the part of the page it loads aria-busy and described by the bar while it runs, and announces completion once through a polite live region with a translatable message. Its CSS draws the bar the same in every engine, in light, dark and forced colours, with a moving fill while the progress is unknown that slows down for reduced motion and runs the other way in right-to-left text. In React and Vue a missing name is a compile error; in development the element reports a missing name, a value outside 0 to max, a max of 0 or less, ARIA value attributes and a region that is not on the page.",
  status: "beta",
  files: ["progress-element.ts", "progress.css"],
  frameworks: {
    react: { files: ["react/progress.tsx"] },
    vue: { files: ["vue/progress.vue"] },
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
      name: "label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Visible label, rendered as a <label> above the bar.",
    },
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name without a visible label.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the bar, such as a heading.",
    },
    {
      name: "value",
      type: "number | null",
      required: false,
      description: "How far the task is, from 0 to max. Leave it out while the progress is unknown.",
    },
    {
      name: "max",
      type: "number",
      required: false,
      defaultValue: "1",
      description: "The value of a finished task.",
    },
    {
      name: "valueText",
      type: "AccessibleText",
      required: false,
      description: "The value as people read it, such as \"3 of 8 files\"; screen readers hear it on the bar.",
    },
    {
      name: "region",
      type: "string",
      required: false,
      description: "Id of the part of the page the progress loads: aria-busy while the bar runs.",
    },
    {
      name: "completeMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"{label}: complete\"",
      description: "Announced when the bar reaches max; {label} is the bar's name.",
    },
    {
      name: "id",
      type: "string",
      required: false,
      description: "Id of the <progress>; generated when left out.",
    },
    {
      name: "...progress attributes",
      type: "ProgressHTMLAttributes",
      required: false,
      description: "Go to the <progress>: className, aria-describedby, ref. Not aria-valuenow or aria-valuetext.",
      vue: "other attributes",
    },
  ],
  element: {
    tag: "artui-progress",
    attributes: [
      {
        name: "region",
        type: "string",
        required: false,
        description: "Id of the part of the page the progress loads: aria-busy and described by the bar while it runs.",
      },
      {
        name: "complete-message",
        type: "string",
        required: false,
        defaultValue: "\"{label}: complete\"",
        description: "Announced when the bar reaches max; {label} is the bar's name.",
      },
    ],
    markup: [
      {
        element: "<progress>",
        placement: "direct child",
        required: true,
        needsOneOf: ["<label for>", "aria-label", "aria-labelledby"],
        description: "The bar, with value and max; no value while the progress is unknown.",
      },
      {
        element: "<label for>",
        placement: "before <artui-progress>",
        required: false,
        description: "Visible label.",
      },
      {
        element: "[data-artui-value]",
        placement: "direct child",
        required: false,
        needs: ["text"],
        description: "The value as people read it; the element makes it the bar's aria-valuetext.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "With region, the part of the page being loaded is aria-busy and described by the bar while it runs, and both go when it completes or leaves the page. The element warns when that part is a <div> without a role, which screen readers ignore.",
    },
    {
      wcag: "1.4.11",
      description:
        "The bar's edge has 3.7:1 contrast with the page and the fill at least 5.3:1 with the track (light; 4.2:1 and 9.4:1 dark). In forced colours they take system colours.",
    },
    {
      wcag: "2.2.2",
      description:
        "The fill moves only while the progress is unknown and stops when the task ends or gets a value. With reduced motion it slows to one pass in 10 seconds; it never stands still, so the task does not look stuck.",
    },
    {
      wcag: "4.1.2",
      description:
        "The native <progress> is a progress bar with its value and maximum, also without script. React and Vue require exactly one of label, aria-label or aria-labelledby; the element reports a missing name, a value outside 0 to max, a max of 0 or less and ARIA value attributes that would contradict the native ones. The value text becomes aria-valuetext, unless it only says the percentage.",
    },
    {
      wcag: "4.1.3",
      description:
        "Reaching max is announced once through a polite live region; the steps before it are not. The message is translatable and a bar that is complete when the page loads is not announced.",
    },
  ],
  examples: [
    {
      name: "Upload",
      description: "The value text says what the bar shows; screen readers hear it on the bar.",
      code: `<Progress label="Uploading files" value={done} max={8} valueText={\`\${done} of 8 files\`} />`,
    },
    {
      name: "Loading a region",
      description:
        "region marks the results aria-busy while they load; reaching max is announced. Leave value out while the size of the task is unknown.",
      code: `<Progress label="Loading results" value={loaded} max={total} region="results" />
<section id="results" aria-label="Results">…</section>`,
    },
    {
      name: "Vue",
      description:
        "Import Progress from progress.vue, the Vue layer file the CLI writes; it imports the element. vue-tsc rejects a Progress without a name or with two.",
      code: `<script setup lang="ts">
import Progress from '@/components/ui/vue/progress.vue';
</script>

<template>
  <Progress label="Uploading files" :value="done" :max="8" :value-text="\`\${done} of 8 files\`" />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the label and <progress> yourself and import progress-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Host attributes: region and complete-message.",
      code: `<label for="upload">Uploading files</label>
<artui-progress>
  <progress id="upload" max="8" value="3"></progress>
  <span data-artui-value>3 of 8 files</span>
</artui-progress>`,
    },
  ],
  related: ["Meter"],
  donts: [
    {
      code: `<Progress label="Disk used" value={80} max={100} />`,
      reason: "A measurement, not a task. Use Meter: screen readers then call it a meter, not a progress bar. The element cannot tell.",
    },
    {
      code: `<artui-progress><progress value="40"></progress></artui-progress>`,
      reason:
        "No name, and a percentage without max: the bar runs from 0 to 1, so the browser shows it full. In development the element reports both.",
    },
  ],
};
