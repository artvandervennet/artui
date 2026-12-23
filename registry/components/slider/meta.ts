import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Slider",
  description:
    "The <artui-slider> custom element wraps one native <input type=\"range\">, or two for a range. The inputs work and submit with their form before any script runs. When one thumb is pushed past the other, the other takes over the move and the focus, so the first input always holds the lower value. The element draws the track fill and optional value labels, and in development reports unnamed thumbs, an unnamed range group and invalid steps or values. In React and Vue a thumb without a name is a compile error.",
  status: "stable",
  files: ["slider-element.ts", "slider.css"],
  frameworks: {
    react: { files: ["react/slider.tsx"], registryDependencies: ["lib/use-element-event.ts"] },
    vue: { files: ["vue/slider.vue"] },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom.ts", "lib/shadow.ts", "lib/wcag.ts"],
  props: [
    {
      name: "children",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      when: "without thumbs",
      description: "Name of the single thumb, written as its aria-label.",
      only: "react",
    },
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of the single thumb, or of the group with thumbs.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the thumb, or the group with thumbs.",
    },
    {
      name: "thumbs",
      type: "readonly [SliderThumbDescriptor, SliderThumbDescriptor]",
      required: false,
      description: "Two thumbs make a range; each needs aria-label or aria-labelledby.",
    },
    {
      name: "value",
      type: "number | readonly [number, number]",
      required: false,
      description: "The value, controlled; a pair with thumbs.",
      vue: "v-model",
    },
    {
      name: "defaultValue",
      type: "number | readonly [number, number]",
      required: false,
      defaultValue: "min, or [min, max]",
      description: "The starting value, uncontrolled.",
    },
    {
      name: "onValueChange",
      type: "(value: number | readonly [number, number]) => void",
      required: false,
      description: "Called with the new value, typed like value.",
      vue: "@update:model-value",
    },
    {
      name: "min",
      type: "number",
      required: false,
      defaultValue: "0",
      description: "Lowest value.",
    },
    {
      name: "max",
      type: "number",
      required: false,
      defaultValue: "100",
      description: "Highest value.",
    },
    {
      name: "step",
      type: "number",
      required: false,
      defaultValue: "(max - min) / 100",
      description: "Arrow-key step; above 0 and at most max - min.",
    },
    {
      name: "largeStep",
      type: "number",
      required: false,
      description: "Page Up and Page Down step.",
    },
    {
      name: "orientation",
      type: "\"horizontal\" | \"vertical\"",
      required: false,
      defaultValue: "\"horizontal\"",
      description: "Vertical puts the minimum at the bottom.",
    },
    {
      name: "formatValue",
      type: "(value: number, thumbIndex: number) => string",
      required: false,
      description: "Text for aria-valuetext and the value labels.",
    },
    {
      name: "showValues",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Shows the bounds and values as text; screen readers skip it.",
    },
    {
      name: "disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Disables every thumb.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-slider>.",
    },
  ],
  element: {
    tag: "artui-slider",
    attributes: [
      {
        name: "aria-label",
        type: "string",
        required: false,
        oneOf: "group name",
        when: "two inputs",
        description: "Name of the group the two thumbs form.",
      },
      {
        name: "aria-labelledby",
        type: "string",
        required: false,
        oneOf: "group name",
        when: "two inputs",
        description: "Id of the element that names the group.",
      },
      {
        name: "value",
        type: "string",
        required: false,
        description: "Makes the slider controlled: \"40\", or \"20 80\" for a range.",
      },
      {
        name: "orientation",
        type: "\"horizontal\" | \"vertical\"",
        required: false,
        defaultValue: "\"horizontal\"",
        description: "Vertical puts the minimum at the bottom.",
      },
      {
        name: "large-step",
        type: "number",
        required: false,
        description: "Page Up and Page Down step; else the browser's.",
      },
      {
        name: "disabled",
        type: "boolean",
        required: false,
        description: "Disables every input.",
      },
      {
        name: "show-values",
        type: "boolean",
        required: false,
        description: "Shows the bounds and values as text; screen readers skip it.",
      },
      {
        name: "min-label",
        type: "string",
        required: false,
        description: "Text for the lower bound instead of min.",
      },
      {
        name: "max-label",
        type: "string",
        required: false,
        description: "Text for the upper bound instead of max.",
      },
    ],
    markup: [
      {
        element: "<input type=\"range\">",
        placement: "direct child, one or two",
        required: true,
        needsOneOf: ["aria-label", "aria-labelledby", "<label for>"],
        description: "A thumb; two make a range, with the same min, max and step and the lower value first.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "A range is a role=\"group\" named with aria-label or aria-labelledby; only a development check enforces it.",
    },
    {
      wcag: "2.1.1",
      description:
        "Each thumb is a native <input type=\"range\">; large-step sets Page Up and Page Down.",
    },
    {
      wcag: "2.1.2",
      description: "Each input is in the tab order; Tab leaves the slider.",
    },
    {
      wcag: "2.4.3",
      description: "Tab order is the first input, then the second. The thumbs never swap.",
    },
    {
      wcag: "2.4.7",
      description:
        "The focused thumb gets an outline from --artui-focus-ring around the thumb itself.",
    },
    {
      wcag: "2.5.5",
      description: "Each thumb has a 44 by 44 px touch target.",
    },
    {
      wcag: "3.2.2",
      description: "Changing the value never submits a form or moves focus.",
    },
    {
      wcag: "4.1.2",
      description:
        "The browser exposes each input as a slider with its value, min and max. formatValue or aria-valuetext adds the text value.",
    },
    {
      wcag: "1.4.11",
      description:
        "The rail is --artui-control-border (3.7:1 on the default background); the fill and thumb ring use currentColor. Each has a token, and all switch to system colours in forced-colors mode.",
    },
  ],
  examples: [
    {
      name: "Single-thumb price slider",
      description: "Uncontrolled with aria-valuetext wired from formatValue.",
      code: `<Slider
  min={0}
  max={1000}
  step={10}
  defaultValue={250}
  aria-label="Maximum price"
  formatValue={(v) => \`€\${v}\`}
/>`,
    },
    {
      name: "Range slider",
      description: "Two-thumb range with per-thumb names enforced at compile time.",
      code: `<Slider
  min={0}
  max={1000}
  step={10}
  defaultValue={[100, 750]}
  aria-label="Price range"
  formatValue={(v) => \`€\${v}\`}
  thumbs={[
    { 'aria-label': 'Minimum price' },
    { 'aria-label': 'Maximum price' },
  ]}
/>`,
    },
    {
      name: "Non-numeric domain",
      description: "Weekday picker using formatValue for user-friendly value text.",
      code: `const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
<Slider
  min={0}
  max={6}
  step={1}
  defaultValue={1}
  aria-label="Pickup day"
  formatValue={(v) => days[v]}
/>`,
    },
    {
      name: "Vertical orientation",
      description: "Volume slider oriented vertically.",
      code: `<Slider
  min={0}
  max={100}
  step={1}
  defaultValue={50}
  orientation="vertical"
  aria-label="Volume"
/>`,
    },
    {
      name: "Controlled",
      description: "External state manages the value.",
      code: `const [price, setPrice] = useState(500);
<Slider
  min={0}
  max={1000}
  step={10}
  value={price}
  onValueChange={setPrice}
  aria-label="Budget"
  formatValue={(v) => \`€\${v}\`}
/>`,
    },
    {
      name: "Show values",
      description: "Display min/max bounds and the live thumb value visually. The labels are aria-hidden; screen readers read the value and aria-valuetext from the inputs.",
      code: `<Slider
  min={0}
  max={100}
  step={1}
  defaultValue={40}
  aria-label="Volume"
  showValues
  formatValue={(v) => \`\${v}%\`}
/>`,
    },
    {
      name: "Vue",
      description:
        "Import Slider from slider.vue, the Vue layer file the CLI writes; slider.vue imports the element. v-model takes a number, or [low, high] together with thumbs. A single thumb takes aria-label or aria-labelledby; a missing name is a vue-tsc error. No isCustomElement setting is needed.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Slider from '@/components/ui/vue/slider.vue';

const budget = ref(500);
</script>

<template>
  <Slider
    v-model="budget"
    :min="0"
    :max="1000"
    :step="10"
    aria-label="Budget"
    :format-value="(value) => \`€\${value}\`"
  />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the native range inputs inside <artui-slider> and import slider-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Host attributes: aria-label or aria-labelledby (the group name, required for two inputs), orientation, disabled, large-step, show-values, min-label, max-label and value (\"40\" or \"20 80\", makes the slider controlled). Give each input a name to submit it with a form. The element does not write aria-valuetext; set it from your own input listener when the number alone does not say enough. Events: the inputs' own input and change, plus artui-change on the host with detail.value, an array of every thumb's value.",
      code: `<artui-slider>
  <input type="range" name="volume" min="0" max="100" step="1" value="40" aria-label="Volume">
</artui-slider>

<artui-slider aria-label="Price range" large-step="100" show-values>
  <input type="range" name="min-price" min="0" max="1000" step="10" value="100" aria-label="Minimum price">
  <input type="range" name="max-price" min="0" max="1000" step="10" value="750" aria-label="Maximum price">
</artui-slider>`,
    },
  ],
  related: ["Accordion", "Dialog"],
  donts: [
    {
      code: `<Slider
  min={0} max={100}
  thumbs={[{}, {}]}
/>`,
      reason:
        "Empty thumb descriptors. Compile error in React and Vue: each SliderThumbDescriptor needs children, aria-label or aria-labelledby. Where you write the inputs yourself (HTML, Svelte, Angular), the element reports an unnamed input in development.",
    },
    {
      code: `<Slider
  min={0} max={100}
  thumbs={[{ 'aria-label': 'Min' }, { 'aria-label': 'Max' }]}
/>`,
      reason:
        "Range slider without a group name. It compiles, but in development the element reports it (WCAG 1.3.1). Add aria-label or aria-labelledby on the Slider.",
    },
    {
      code: `<Slider min={0} max={100} defaultValue={150} aria-label="Speed" />`,
      reason:
        "defaultValue outside min and max. The browser moves the thumb to 100, and in development the element reports the value (WCAG 4.1.2).",
    },
    {
      code: `<artui-slider aria-label="Price range">
  <input type="range" min="0" max="100" value="20" aria-label="Minimum price">
  <input type="range" min="0" max="200" value="80" aria-label="Maximum price">
</artui-slider>`,
      reason:
        "Two inputs on different scales. The fill and the hand-over between thumbs assume one scale, so the element reports it in development (WCAG 4.1.2). Give both inputs the same min, max and step.",
    },
  ],
};
