import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "CheckboxGroup",
  description:
    "The <artui-checkbox-group> custom element enhances a <fieldset> with a <legend> and native checkboxes, each in its own <label>. The checkboxes keep form submission and no-script behaviour; the element adds what HTML can't say: min, max and required (at least one) for the group, enforced with a custom validity message on the first box so the browser blocks the submit, shown in the fieldset and tied to it with aria-describedby; a select-all checkbox kept checked, unchecked or mixed (the native indeterminate state); and aria-describedby from each box to its description. variant=\"cards\" draws each option as a bordered card that is its label. In React and Vue a missing or empty legend, a max without a hint, and select-all next to max are compile errors; in development the element reports wrong markup in every framework. A single checkbox, such as accepting terms, needs no component: write the native <input type=\"checkbox\" required> with its <label>.",
  status: "beta",
  files: ["checkbox-group-element.ts", "checkbox-group.css"],
  frameworks: {
    react: {
      files: ["react/checkbox-group.tsx"],
      registryDependencies: ["lib/class-name.ts", "lib/use-element-event.ts", "lib/use-required-context.ts"],
    },
    vue: {
      files: ["vue/checkbox-group-option.vue", "vue/checkbox-group.vue"],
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
    "lib/live-region.ts",
    "lib/shadow.ts",
    "lib/visually-hidden.ts",
    "lib/wcag.ts",
  ],
  props: [
    {
      name: "legend",
      type: "AccessibleText",
      required: true,
      description: "Visible name of the group. Or pass aria-labelledby with the id of a heading outside it; never both.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      description: "Id of a heading outside the group that names it, instead of legend.",
    },
    {
      name: "value",
      type: "readonly string[]",
      required: false,
      description: "The checked values; makes the group controlled (Vue: v-model). The element holds the boxes to it.",
    },
    {
      name: "defaultValue",
      type: "readonly string[]",
      required: false,
      description: "The values checked at first in an uncontrolled group. Rendered as checked in the server HTML.",
    },
    {
      name: "onValueChange",
      type: "(value: string[]) => void",
      required: false,
      description: "Called with every checked value, in document order, after the user changes the boxes (Vue: update:modelValue).",
    },
    {
      name: "name",
      type: "string",
      required: false,
      description: "Form field name every checkbox shares.",
    },
    {
      name: "hint",
      type: "string",
      required: false,
      description: "Help text below the legend, read with the group. Required with max.",
    },
    {
      name: "error",
      type: "string",
      required: false,
      description: "An error that applies now, such as one from the server. Shown in the fieldset, tied to it, and marks the boxes aria-invalid.",
    },
    {
      name: "required",
      type: "boolean",
      required: false,
      description: "At least one box must be checked before the form submits (the same as min={1}).",
    },
    {
      name: "min",
      type: "number",
      required: false,
      description: "Fewest boxes to check before the form submits.",
    },
    {
      name: "max",
      type: "number",
      required: false,
      description: "Most boxes to check before the form submits. Needs a hint, and rules out selectAll. Boxes stay enabled; one too many shows and announces the message.",
    },
    {
      name: "minMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: '"Select at least {min}."',
      description: "Message when too few are checked; {min} is filled in.",
    },
    {
      name: "maxMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: '"Select no more than {max}."',
      description: "Message when too many are checked; {max} is filled in.",
    },
    {
      name: "selectAll",
      type: "boolean",
      required: false,
      description: "Adds a select-all checkbox, kept checked, unchecked or mixed by the element. Hidden until the element runs.",
    },
    {
      name: "selectAllLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: '"Select all"',
      description: "Name of the select-all checkbox.",
    },
    {
      name: "variant",
      type: '"list" | "cards"',
      required: false,
      defaultValue: '"list"',
      description: '"cards" draws each option as a bordered card that is its label, so a press anywhere on it ticks the box.',
    },
    {
      name: "orientation",
      type: '"vertical" | "horizontal"',
      required: false,
      defaultValue: '"vertical"',
      description: "Lays the options out in a column or a row.",
    },
    {
      name: "disabled",
      type: "boolean",
      required: false,
      description: "Disables every checkbox through the fieldset.",
    },
    {
      name: "Option.value",
      type: "string",
      required: true,
      description: "Submitted with the form and listed in the group's value. Unique in the group.",
    },
    {
      name: "Option.children",
      type: "AccessibleText | ReactElement",
      required: true,
      description: "The option's visible name (Vue: the default slot).",
    },
    {
      name: "Option.description",
      type: "string",
      required: false,
      description: "Extra text below the name, tied with aria-describedby and kept out of the name.",
    },
    {
      name: "Option.disabled",
      type: "boolean",
      required: false,
      description: "Disables this one box. Select-all leaves it alone.",
    },
  ],
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The options sit in a <fieldset> whose <legend> names the group, so screen readers say the group's name when focus enters it. Each checkbox has its own <label>.",
    },
    {
      wcag: "3.3.1",
      description:
        "A group with too few or too many boxes carries a custom validity message on its first enabled box, so the browser blocks the submit, focuses it and says why. The same message shows in the fieldset, is added to its aria-describedby after the hint, and marks the boxes aria-invalid.",
    },
    {
      wcag: "3.3.2",
      description:
        "With max, React and Vue require a hint that says the limit up front; the element warns about a limit without one.",
    },
    {
      wcag: "4.1.2",
      description:
        "Select-all is a native checkbox whose mixed state is the native indeterminate property, so screen readers say checked, not checked or mixed themselves.",
    },
    {
      wcag: "4.1.3",
      description:
        "One box too many, or leaving the group with too few after a change, announces the message through a polite live region. On submit the browser's own report speaks instead, so the message is not said twice.",
    },
    {
      wcag: "2.5.8",
      description:
        "The whole label is the target and each option is at least 44px high; in cards the whole card is the label.",
    },
  ],
  examples: [
    {
      name: "Basic",
      description: "An uncontrolled group that submits with its form.",
      code: `<CheckboxGroup legend="Toppings" name="toppings" defaultValue={["cheese"]}>
  <CheckboxGroup.Option value="cheese">Cheese</CheckboxGroup.Option>
  <CheckboxGroup.Option value="ham" description="From the farm">Ham</CheckboxGroup.Option>
  <CheckboxGroup.Option value="olives">Olives</CheckboxGroup.Option>
</CheckboxGroup>`,
    },
    {
      name: "Controlled with a limit",
      description:
        "max needs a hint. The boxes stay enabled at the limit: ticking one too many shows and announces the message, and the form won't submit until one is unticked.",
      code: `const [toppings, setToppings] = useState<string[]>([]);
<CheckboxGroup
  legend="Toppings"
  name="toppings"
  hint="Choose up to 2."
  max={2}
  value={toppings}
  onValueChange={setToppings}
>
  <CheckboxGroup.Option value="cheese">Cheese</CheckboxGroup.Option>
  <CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>
  <CheckboxGroup.Option value="olives">Olives</CheckboxGroup.Option>
</CheckboxGroup>`,
    },
    {
      name: "Select all",
      description: "A select-all checkbox the element keeps checked, unchecked or mixed. It ticks only enabled boxes.",
      code: `<CheckboxGroup legend="Wishes to take over" name="wishes" selectAll required>
  <CheckboxGroup.Option value="12">Wool socks</CheckboxGroup.Option>
  <CheckboxGroup.Option value="13">Teapot</CheckboxGroup.Option>
  <CheckboxGroup.Option value="14" disabled description="Already on your list">Board game</CheckboxGroup.Option>
</CheckboxGroup>`,
    },
    {
      name: "Cards",
      description: "Each option is a bordered card; a press anywhere on it ticks the box.",
      code: `<CheckboxGroup legend="Notifications" variant="cards" orientation="horizontal">
  <CheckboxGroup.Option value="email" description="A summary once a day">Email</CheckboxGroup.Option>
  <CheckboxGroup.Option value="push" description="Right away, on this device">Push</CheckboxGroup.Option>
</CheckboxGroup>`,
    },
    {
      name: "Vue",
      description:
        "Import CheckboxGroup from checkbox-group.vue and CheckboxGroupOption from checkbox-group-option.vue. v-model holds the checked values. vue-tsc rejects a group without legend or aria-labelledby, max without hint, and select-all next to max.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import CheckboxGroup from '@/components/ui/vue/checkbox-group.vue';
import CheckboxGroupOption from '@/components/ui/vue/checkbox-group-option.vue';

const toppings = ref<string[]>([]);
</script>

<template>
  <CheckboxGroup v-model="toppings" legend="Toppings" name="toppings" :max="2" hint="Choose up to 2.">
    <CheckboxGroupOption value="cheese">Cheese</CheckboxGroupOption>
    <CheckboxGroupOption value="ham" description="From the farm">Ham</CheckboxGroupOption>
  </CheckboxGroup>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the fieldset yourself and import checkbox-group-element.ts once. The same markup works in Svelte and Angular. Host attributes: required, min, max, min-message, max-message, value (a JSON list that the boxes follow), variant, orientation. Mark the hint with data-artui-hint, an error from the server with data-artui-error-message, descriptions with data-artui-description and the select-all label with data-artui-select-all. The element writes the validation message into [data-artui-validation-message], adding one when there is none. Listen for artui-change (detail.value) or the boxes' own change; read and set the host's value property.",
      code: `<artui-checkbox-group max="2">
  <fieldset>
    <legend>Toppings</legend>
    <p data-artui-hint>Choose up to 2.</p>
    <label>
      <input type="checkbox" name="toppings" value="cheese">
      Cheese
    </label>
    <label>
      <input type="checkbox" name="toppings" value="ham" aria-labelledby="ham-title">
      <span id="ham-title">Ham</span>
      <span data-artui-description>From the farm</span>
    </label>
  </fieldset>
</artui-checkbox-group>`,
    },
    {
      name: "A single checkbox",
      description:
        "One checkbox on its own, such as accepting terms, needs no component: the native control already does it all. required blocks the submit with the browser's message, the <label> names it, and aria-describedby ties a hint or a server error to it. Keep links out of the label.",
      code: `<input type="checkbox" id="terms" name="terms" required aria-describedby="terms-hint">
<label for="terms">I accept the terms of use</label>
<p id="terms-hint">Read the <a href="/terms">terms of use</a>.</p>`,
    },
  ],
  related: ["RadioGroup", "Select"],
  donts: [
    {
      code: `<CheckboxGroup max={3}>…</CheckboxGroup>`,
      reason:
        "No legend, and a limit nobody is told about. Both are compile errors in React and Vue: the group needs a legend (or aria-labelledby), and max needs a hint that says the limit before the user starts.",
    },
    {
      code: `<CheckboxGroup legend="Wishes" max={3} hint="Choose up to 3." selectAll>…</CheckboxGroup>`,
      reason:
        "Select-all would tick more boxes than max allows. A compile error in React and Vue; reported in development in plain HTML.",
    },
    {
      code: `<label><input type="checkbox" name="terms" value="yes"> I accept the <a href="/terms">terms</a></label>`,
      reason:
        "A link inside a label becomes part of the checkbox's name, and pressing it may tick the box. Put the link in a hint or description outside the label. The element reports it in development.",
    },
    {
      code: `<input type="checkbox" name="toppings" value="ham" required>`,
      reason:
        "required on one box of a group means that very box must be ticked. To ask for at least one choice, put required on the group. The element warns about it.",
    },
    {
      code: `<artui-checkbox-group><input type="checkbox" id="news"><label for="news">Send me news</label></artui-checkbox-group>`,
      reason:
        "A single checkbox needs no group: write the native checkbox and its label. The element reports a group without a fieldset.",
    },
  ],
};
