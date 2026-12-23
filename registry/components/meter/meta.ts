import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Meter",
  description:
    "The <artui-meter> custom element wraps one native <meter>: a measurement within a known range, such as disk space used, a battery or a password's strength. The <meter> is a meter to browsers and screen readers with or without script, with min, max and the low, high and optimum thresholds that make the browser colour a worse value differently. The element gives it a visible value text, such as \"80 of 100 GB, almost full\", as aria-valuetext. Its CSS draws the meter the same in every engine, in light, dark and forced colours. In React and Vue a missing name, and low, high or optimum without a value text, are compile errors; in development the element reports a missing name or value, min not below max, a value or threshold outside the range, low above high, ARIA value attributes, and a value in a worse range that only the colour shows.",
  status: "beta",
  files: ["meter-element.ts", "meter.css"],
  frameworks: {
    react: { files: ["react/meter.tsx"] },
    vue: { files: ["vue/meter.vue"] },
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
      name: "label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Visible label, rendered as a <label> above the meter.",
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
      description: "Id of the element that names the meter, such as a heading.",
    },
    {
      name: "value",
      type: "number",
      required: true,
      description: "The measurement, between min and max.",
    },
    {
      name: "min",
      type: "number",
      required: false,
      defaultValue: "0",
      description: "The lowest value.",
    },
    {
      name: "max",
      type: "number",
      required: false,
      defaultValue: "1",
      description: "The highest value.",
    },
    {
      name: "low",
      type: "number",
      required: false,
      description: "Where the low range ends.",
    },
    {
      name: "high",
      type: "number",
      required: false,
      description: "Where the high range starts.",
    },
    {
      name: "optimum",
      type: "number",
      required: false,
      description: "The best value: says whether low, high or the middle range is good.",
    },
    {
      name: "valueText",
      type: "AccessibleText",
      required: true,
      when: "with low, high or optimum",
      description: "The value as people read it, such as \"Almost full\"; screen readers hear it on the meter.",
    },
    {
      name: "id",
      type: "string",
      required: false,
      description: "Id of the <meter>; generated when left out.",
    },
    {
      name: "...meter attributes",
      type: "MeterHTMLAttributes",
      required: false,
      description: "Go to the <meter>: className, aria-describedby, ref. Not aria-valuenow or aria-valuetext.",
      vue: "other attributes",
    },
  ],
  element: {
    tag: "artui-meter",
    attributes: [],
    markup: [
      {
        element: "<meter>",
        placement: "direct child",
        required: true,
        needs: ["value"],
        needsOneOf: ["<label for>", "aria-label", "aria-labelledby"],
        description: "The meter, with min, max and optionally low, high and optimum.",
      },
      {
        element: "<label for>",
        placement: "before <artui-meter>",
        required: false,
        description: "Visible label.",
      },
      {
        element: "[data-artui-value]",
        placement: "direct child",
        required: false,
        needs: ["text"],
        when: "a value in a worse range",
        description: "The value as people read it; the element makes it the meter's aria-valuetext.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.4.1",
      description:
        "The browser colours a value in a worse range differently. React and Vue require a value text with low, high or optimum, and the element reports a value in a worse range without one, so the state is also in words.",
    },
    {
      wcag: "1.4.11",
      description:
        "The meter's edge has 3.7:1 contrast with the page and each fill at least 3.3:1 with the track (light; 4.2:1 and 4:1 dark). In forced colours they take system colours.",
    },
    {
      wcag: "4.1.2",
      description:
        "The native <meter> is a meter with its value, minimum and maximum, also without script. React and Vue require exactly one of label, aria-label or aria-labelledby; the element reports a missing name or value, a range or threshold that does not fit, and ARIA value attributes that would contradict the native ones. The value text becomes aria-valuetext, unless it only says the percentage.",
    },
  ],
  examples: [
    {
      name: "Disk space",
      description: "Above high is bad here, so optimum sits low. The value text says it in words.",
      code: `<Meter label="Disk used" value={80} max={100} low={70} high={90} optimum={20} valueText="80 of 100 GB, almost full" />`,
    },
    {
      name: "Vue",
      description:
        "Import Meter from meter.vue, the Vue layer file the CLI writes; it imports the element. vue-tsc rejects a Meter without a name, and low, high or optimum without value-text.",
      code: `<script setup lang="ts">
import Meter from '@/components/ui/vue/meter.vue';
</script>

<template>
  <Meter label="Disk used" :value="80" :max="100" :low="70" :high="90" :optimum="20" value-text="80 of 100 GB, almost full" />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the label and <meter> yourself and import meter-element.ts once in your bundle. The same markup works in Svelte and Angular templates.",
      code: `<label for="disk">Disk used</label>
<artui-meter>
  <meter id="disk" max="100" low="70" high="90" optimum="20" value="80"></meter>
  <span data-artui-value>80 of 100 GB, almost full</span>
</artui-meter>`,
    },
  ],
  related: ["Progress"],
  donts: [
    {
      code: `<Meter label="Uploading" value={3} max={8} />`,
      reason: "Task progress, not a measurement. Use Progress: screen readers then call it a progress bar. The element cannot tell.",
    },
    {
      code: `<Meter label="Disk used" value={95} max={100} high={90} optimum={20} />`,
      reason:
        "Only the red fill says the disk is nearly full. A compile error in React and Vue: pass valueText. In plain HTML the element reports it in development (WCAG 1.4.1).",
    },
  ],
};
