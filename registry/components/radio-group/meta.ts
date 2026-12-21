import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "RadioGroup",
  description:
    "The <artui-radio-group> custom element enhances a <fieldset> with a <legend> and native radios that share one name. The radios keep the browser's arrow keys, form submission, required and no-script behaviour; the element mirrors the checked radio in value, fires artui-change, shows the error of a required group submitted with nothing chosen or of an error attribute (data-invalid on the host, aria-invalid on the radios, the message in the fieldset's aria-describedby while it shows) and reports wrong markup in development. variant=\"cards\" draws each option as a bordered card that is its label, so the whole card is clickable without script. In React and Vue a missing or empty legend, an empty required message and a controlled value without a change handler are compile errors.",
  status: "beta",
  files: ["radio-group-element.ts", "radio-group.css"],
  frameworks: {
    react: { files: ["react/radio-group.tsx"], registryDependencies: ["lib/use-required-context.ts", "lib/class-name.ts"] },
    vue: {
      files: ["vue/radio-group.vue", "vue/radio-group-option.vue"],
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
      name: "legend",
      type: "AccessibleText",
      required: true,
      description: "Visible name of the group. Or pass aria-labelledby with the id of a heading outside it; never both.",
    },
    {
      name: "value",
      type: "string",
      required: false,
      description: "The chosen value, \"\" for none; pass onValueChange with it (Vue: v-model).",
    },
    {
      name: "defaultValue",
      type: "string",
      required: false,
      description: "Uncontrolled first choice. The server HTML already shows it checked.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      required: false,
      description: "Runs with the value the user picks (Vue: @update:model-value).",
    },
    {
      name: "name",
      type: "string",
      required: false,
      description: "Form field name every radio shares. Generated when left out.",
    },
    {
      name: "hint",
      type: "string",
      required: false,
      description: "Help text below the legend, read with the group (aria-describedby on the fieldset).",
    },
    {
      name: "required",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "One option must be chosen before the form submits. A failed submit shows requiredMessage.",
    },
    {
      name: "requiredMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Choose an option.\"",
      description: "Shown after a submit with nothing chosen. Word it after the question, such as \"Choose a delivery option.\"",
    },
    {
      name: "error",
      type: "string",
      required: false,
      description: "An error that applies now, such as one from the server. Shown under the legend, marks the radios invalid.",
    },
    {
      name: "variant",
      type: "'list' | 'cards'",
      required: false,
      defaultValue: "'list'",
      description: "cards draws each option as a bordered card that is clickable as a whole.",
    },
    {
      name: "orientation",
      type: "'vertical' | 'horizontal'",
      required: false,
      defaultValue: "'vertical'",
      description: "Lays the options out in a column or a row. Layout only: the arrow keys work the same.",
    },
    {
      name: "disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Disables the whole fieldset.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the <artui-radio-group> host (Vue: class).",
    },
    {
      name: "Option.value",
      type: "string",
      required: true,
      description: "Submitted with the form. Unique in the group (Vue: RadioGroupOption).",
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
      description: "Extra text below the name, read as the radio's description and kept out of its name.",
    },
    {
      name: "Option.disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Disables this option only.",
    },
  ],
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The options are a <fieldset> named by its <legend>, so screen readers say the question with each answer. A description is tied to its radio with aria-describedby. The element reports a fieldset without a group name and a description that is read as part of the name.",
    },
    {
      wcag: "2.1.1",
      description:
        "Native radios: Tab reaches the group, the arrow keys move and check, Space checks. The element reports radios that do not share one name, which breaks the arrow keys.",
    },
    {
      wcag: "3.3.1",
      description:
        "After a submit with nothing chosen, or with an error passed in, the radios get aria-invalid=\"true\" and the visible message joins the fieldset's aria-describedby; it is linked only while it shows. The browser moves focus to the first radio, which reads the error.",
    },
    {
      wcag: "4.1.2",
      description:
        "Every radio is named by its <label>. The element reports an unlabelled radio, duplicate values and interactive content inside a label.",
    },
    {
      wcag: "2.5.8",
      description: "Each option's label is at least 44 pixels tall, and in cards the whole card is the target.",
    },
    {
      wcag: "2.4.7",
      description:
        "The focused radio, or the focused card, shows var(--artui-focus-ring). It uses :focus, because Safari stops matching :focus-visible after an arrow key.",
    },
  ],
  examples: [
    {
      name: "List",
      description: "A plain list of radios, required in a form.",
      code: `<RadioGroup legend="Delivery" name="delivery" required>
  <RadioGroup.Option value="standard">Standard</RadioGroup.Option>
  <RadioGroup.Option value="express">Express</RadioGroup.Option>
  <RadioGroup.Option value="pickup">Pick up in a shop</RadioGroup.Option>
</RadioGroup>`,
    },
    {
      name: "Cards",
      description: "Each option a card with a description; the whole card is clickable.",
      code: `<RadioGroup legend="Share how" variant="cards" value={mode} onValueChange={setMode}>
  <RadioGroup.Option value="copy" description="They get their own copy to change.">Copy</RadioGroup.Option>
  <RadioGroup.Option value="linked" description="They see your changes.">Linked</RadioGroup.Option>
</RadioGroup>`,
    },
    {
      name: "Vue",
      description:
        "Import RadioGroup from radio-group.vue and RadioGroupOption from radio-group-option.vue. Bind the value with v-model. No isCustomElement setting is needed.",
      code: `<script setup lang="ts">
import RadioGroup from '@/components/ui/vue/radio-group.vue';
import RadioGroupOption from '@/components/ui/vue/radio-group-option.vue';

const delivery = ref('standard');
</script>

<template>
  <RadioGroup v-model="delivery" legend="Delivery" variant="cards">
    <RadioGroupOption value="standard" description="3 to 5 working days">Standard</RadioGroupOption>
    <RadioGroupOption value="express">Express</RadioGroupOption>
  </RadioGroup>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the fieldset yourself and import radio-group-element.ts once. The same markup works in Svelte and Angular. Host attributes: value, error, required-message, variant, orientation. Event: artui-change, detail { value }. A description inside a card needs its id in the radio's aria-describedby and aria-labelledby on the title, so it is not read as part of the name.",
      code: `<artui-radio-group variant="cards" required-message="Choose a delivery option.">
  <fieldset>
    <legend>Delivery</legend>
    <p data-artui-error-message></p>
    <label>
      <input type="radio" name="delivery" value="standard" required
        aria-labelledby="standard-title" aria-describedby="standard-text">
      <span id="standard-title">Standard</span>
      <span id="standard-text" data-artui-description>3 to 5 working days</span>
    </label>
    <label>
      <input type="radio" name="delivery" value="express" required> Express
    </label>
  </fieldset>
</artui-radio-group>`,
    },
  ],
  related: ["Select", "Scheme"],
  donts: [
    {
      code: `<RadioGroup legend="Country">{countries.map(…)}</RadioGroup>`,
      reason:
        "More than seven options take long to scan. Use a <select> (or a combobox for long lists); the element warns in development.",
    },
    {
      code: `<label><input type="radio" name="d" value="pickup"> Pick up (<a href="/shops">shops</a>)</label>`,
      reason:
        "A link inside a label: clicking it also checks the radio, and its text becomes part of the radio's name. Put the link after the group. The element reports it.",
    },
    {
      code: `<label><input type="radio" name="d" value="a"> Standard <span data-artui-description>3 to 5 days</span></label>`,
      reason:
        "The description is read as part of the name. Give it an id in the radio's aria-describedby and point aria-labelledby at the title; the React and Vue layers do this for you.",
    },
  ],
};
