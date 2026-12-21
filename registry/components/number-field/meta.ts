import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "NumberField",
  description:
    "The <artui-number-field> custom element turns one text input into a field for a number that can be typed and stepped: a quantity, a price, a percentage. It is a text input, not type=\"number\", because Safari in English reads \"1,5\" as 15, Chrome and Safari read \"1.234,5\" as 1.2345, both without a word, and Chrome changes a focused number input on the scroll wheel. The element makes the input a spinbutton: the arrow keys step, PageUp and PageDown take ten steps, Home and End go to min and max, and the wheel does nothing. It reads and writes the number in the user's language through Intl.NumberFormat, keeps it within min and max on the step grid, and the form submits it as a plain number. Optional step buttons stay out of the tab order and switch off at min and max; a unit is read with the value. The label, hint and error work as in the other form fields: the error shows above the input after the person leaves the field or submits. Without script it is a labelled text input that submits. In React and Vue a missing name, min above max, a step of 0 or less and a starting value outside min and max are compile errors; in development the element reports these and the rest of the wrong markup.",
  status: "beta",
  files: ["number-field-element.ts", "number-field-format.ts", "number-field-types.ts", "number-field.css"],
  frameworks: {
    react: { files: ["react/number-field.tsx"], registryDependencies: ["lib/use-element-event.ts"] },
    vue: { files: ["vue/number-field.vue"] },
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
      description: "Visible label, rendered as a <label> above the field.",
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
      description: "Id of the element that names the field, such as a heading.",
    },
    {
      name: "value",
      type: "number | null",
      required: false,
      description: "The number, controlled; null for an empty field. Pass onValueChange with it.",
      vue: "v-model",
    },
    {
      name: "onValueChange",
      type: "(value: number | null) => void",
      required: false,
      description: "Runs with the number as the person types or steps; null while the field is empty or not a number.",
      vue: "@update:model-value",
    },
    {
      name: "defaultValue",
      type: "number | null",
      required: false,
      description: "The number the field starts with, uncontrolled; not with value.",
    },
    {
      name: "min",
      type: "number",
      required: false,
      description: "The lowest number. A literal above max is a compile error.",
    },
    {
      name: "max",
      type: "number",
      required: false,
      description: "The highest number.",
    },
    {
      name: "step",
      type: "number",
      required: false,
      defaultValue: "1",
      description: "What one arrow key press adds, and the grid every number sits on, counted from min. Above 0.",
    },
    {
      name: "largeStep",
      type: "number",
      required: false,
      defaultValue: "10 × step",
      description: "What PageUp and PageDown add: a whole number of steps.",
    },
    {
      name: "unit",
      type: "string",
      required: false,
      description: "Shown after the number and read with it: \"kg\", \"€\", \"%\".",
    },
    {
      name: "hint",
      type: "ReactNode",
      required: false,
      description: "Help text above the field, read as its description.",
      vueType: "string",
    },
    {
      name: "error",
      type: "string",
      required: false,
      description: "An error from the app, such as a server response; wins over the field's own messages.",
    },
    {
      name: "locale",
      type: "string",
      required: false,
      defaultValue: "the browser's language",
      description: "BCP-47 tag the number is read and written in.",
    },
    {
      name: "stepButtons",
      type: "boolean | { decrease: AccessibleText; increase: AccessibleText }",
      required: false,
      defaultValue: "false",
      description: "Adds a decrease and an increase button, named \"Decrease\" and \"Increase\" or your words, then the field's name.",
    },
    {
      name: "messages",
      type: "Partial<Record<NumberFieldValidity, string>>",
      required: false,
      description: "The field's own messages, translated; {min}, {max}, {lower}, {upper} and {example} are filled in.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-number-field>.",
      vue: "class",
    },
    {
      name: "id",
      type: "string",
      required: false,
      description: "Id of the input; generated when left out.",
    },
    {
      name: "...input attributes",
      type: "InputHTMLAttributes",
      required: false,
      description: "Go to the <input>: name, required, disabled, readOnly, form, ref. Not type, value or onChange.",
      vue: "other attributes",
    },
  ],
  parts: [
    {
      key: "NumberField",
      react: "NumberField",
      vue: "NumberField",
      description: "The field: label, hint, error message, input, unit and step buttons.",
    },
  ],
  element: {
    tag: "artui-number-field",
    attributes: [
      { name: "min", type: "number", required: false, description: "The lowest number." },
      { name: "max", type: "number", required: false, description: "The highest number; not below min." },
      {
        name: "step",
        type: "number",
        required: false,
        defaultValue: "1",
        description: "What one arrow key press adds, and the grid of numbers, counted from min. Above 0.",
      },
      {
        name: "large-step",
        type: "number",
        required: false,
        defaultValue: "10 × step",
        description: "What PageUp and PageDown add: a whole number of steps.",
      },
      {
        name: "locale",
        type: "string",
        required: false,
        defaultValue: "the browser's language",
        description: "BCP-47 tag the number is read and written in.",
      },
      {
        name: "value",
        type: "number",
        required: false,
        description: "Sets the number when it changes, for frameworks that control it. Written as a plain number: 1234.5.",
      },
      {
        name: "step-buttons",
        type: "boolean",
        required: false,
        description: "Adds the decrease and increase buttons when the markup has none.",
      },
      {
        name: "decrease-label",
        type: "string",
        required: false,
        defaultValue: "\"Decrease\"",
        description: "The word before the field's name on a decrease button the element adds.",
      },
      {
        name: "increase-label",
        type: "string",
        required: false,
        defaultValue: "\"Increase\"",
        description: "The word before the field's name on an increase button the element adds.",
      },
      {
        name: "error",
        type: "string",
        required: false,
        description: "An error from the app; wins over the field's own messages.",
      },
      {
        name: "value-missing-message",
        type: "string",
        required: false,
        defaultValue: "\"Enter a number.\"",
        description: "Shown when a required field is empty.",
      },
      {
        name: "bad-input-message",
        type: "string",
        required: false,
        defaultValue: "\"Enter a number, such as {example}.\"",
        description: "Shown when the text is not a number.",
      },
      {
        name: "range-underflow-message",
        type: "string",
        required: false,
        defaultValue: "\"Enter {min} or more.\"",
        description: "Shown below min.",
      },
      {
        name: "range-overflow-message",
        type: "string",
        required: false,
        defaultValue: "\"Enter {max} or less.\"",
        description: "Shown above max.",
      },
      {
        name: "step-mismatch-message",
        type: "string",
        required: false,
        defaultValue: "\"Enter {lower} or {upper}.\"",
        description: "Shown between two steps.",
      },
    ],
    markup: [
      {
        element: "<input>",
        placement: "direct child",
        required: true,
        needsOneOf: ["<label for>", "aria-label", "aria-labelledby"],
        description: "A text input: leave out type, or write type=\"text\". value as a plain number: 1234.5.",
      },
      {
        element: "<label for>",
        placement: "direct child, first",
        required: false,
        description: "Visible label.",
      },
      {
        element: "[data-artui-hint]",
        placement: "direct child, before the input",
        required: false,
        needs: ["id", "in the input's aria-describedby"],
        description: "Help text, read as the description.",
      },
      {
        element: "[data-artui-error-message]",
        placement: "direct child, before the input",
        required: false,
        description: "Where the error shows; the element adds an empty one when it is missing.",
      },
      {
        element: "[data-artui-unit]",
        placement: "direct child, after the input",
        required: false,
        needs: ["text"],
        description: "The unit, read with the value.",
      },
      {
        element: "<button data-artui-decrement>",
        placement: "direct child, before the input",
        required: false,
        needsOneOf: ["text", "aria-label", "aria-labelledby"],
        description: "Decrease button; the element adds one with step-buttons.",
      },
      {
        element: "<button data-artui-increment>",
        placement: "direct child, after the input and unit",
        required: false,
        needsOneOf: ["text", "aria-label", "aria-labelledby"],
        description: "Increase button; the element adds one with step-buttons.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The label, hint and error message are tied to the input with for and aria-describedby; the unit is part of aria-valuetext, and of the description while the field is empty.",
    },
    {
      wcag: "2.1.1",
      description:
        "ArrowUp and ArrowDown step, PageUp and PageDown take ten steps, Home and End go to min and max. The step buttons stay out of the tab order because the keys do the same.",
    },
    {
      wcag: "2.5.8",
      description: "The step buttons are 44 by 44 pixels.",
    },
    {
      wcag: "3.3.1",
      description:
        "An error shows above the input with a mark read as \"Error:\", after the person leaves the field or submits, and goes away as soon as the number is valid. It is announced once, unless focus moves to the field, which reads it.",
    },
    {
      wcag: "3.3.2",
      description:
        "A number in the wrong format stays on screen with a message that gives an example in the user's language, instead of being dropped or read as another number.",
    },
    {
      wcag: "4.1.2",
      description:
        "The input has role=\"spinbutton\" with aria-valuenow, aria-valuemin, aria-valuemax and aria-valuetext. React and Vue require exactly one of label, aria-label or aria-labelledby; each step button is named after the field: \"Increase Quantity\".",
    },
  ],
  examples: [
    {
      name: "Quantity",
      description: "Whole numbers from 1 to 10 with step buttons.",
      code: `<NumberField label="Quantity" name="quantity" min={1} max={10} defaultValue={1} stepButtons />`,
    },
    {
      name: "Price with a unit",
      description: "Two decimals, written in the user's language; the form gets 1234.5.",
      code: `<NumberField label="Price" name="price" min={0} step={0.01} unit="€" defaultValue={1234.5} />`,
    },
    {
      name: "Controlled",
      description: "The app holds the number; null while the field is empty or not a number.",
      code: `const [weight, setWeight] = useState<number | null>(2.5);
<NumberField label="Weight" unit="kg" min={0} step={0.5} value={weight} onValueChange={setWeight} />`,
    },
    {
      name: "Vue",
      description:
        "Import NumberField from number-field.vue, the Vue layer file the CLI writes; it imports the element. Bind the number with v-model.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import NumberField from '@/components/ui/vue/number-field.vue';

const quantity = ref<number | null>(1);
</script>

<template>
  <NumberField v-model="quantity" label="Quantity" :min="1" :max="10" step-buttons />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the parts yourself and import number-field-element.ts once in your bundle. The same markup works in Svelte and Angular templates.",
      code: `<artui-number-field min="1" max="10" step-buttons>
  <label for="qty">Quantity</label>
  <p id="qty-hint" data-artui-hint>Up to 10 per order.</p>
  <p data-artui-error-message></p>
  <input id="qty" name="quantity" value="1" aria-describedby="qty-hint">
</artui-number-field>`,
    },
  ],
  related: ["Slider", "Field"],
  donts: [
    {
      code: `<NumberField label="Quantity" min={10} max={1} />`,
      reason: "min above max. A compile error in React and Vue for literals; in development the element reports it.",
    },
    {
      code: `<artui-number-field>
  <label for="qty">Quantity</label>
  <input id="qty" type="number" min="1">
</artui-number-field>`,
      reason:
        "A number input. Safari in English reads \"1,5\" as 15 and Chrome changes it on the scroll wheel, and min goes on <artui-number-field>, not the input. In development the element reports both.",
    },
    {
      code: `<NumberField label="Card number" />`,
      reason:
        "Not a number to count with. Card numbers, phone numbers and postcodes are text: use a text input with inputmode=\"numeric\" and autocomplete.",
    },
  ],
};
