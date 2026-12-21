import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "OptionGroup",
  description:
    "The <artui-option-group> custom element enhances a <fieldset> with a <legend> and native inputs, each in its own <label>: radios for one choice, or checkboxes with the multiple attribute. The inputs keep form submission, the arrow keys (radios) and no-script behaviour. The element ties each option's description and the group's hint to them with aria-describedby, shows an error passed in or a failed constraint in the fieldset (data-invalid on the host, aria-invalid on the inputs, the message in the fieldset's aria-describedby while it shows) and fires artui-change. Without multiple it mirrors the checked radio in value and shows required-message after a submit with nothing chosen. With multiple it adds min, max and required (at least one), enforced with a custom validity message on the first box so the browser blocks the submit and announced through a live region, and a select-all checkbox kept checked, unchecked or mixed. variant=\"cards\" draws each option as a bordered card that is its label. In React and Vue a missing or empty legend, a controlled value without a change handler, a prop of the other mode, a max without a hint and select-all next to max are compile errors; in development the element reports wrong markup in every framework, inputs of the wrong type for the mode included.",
  status: "beta",
  files: ["option-group-element.ts", "option-group.css"],
  frameworks: {
    react: {
      files: ["react/option-group.tsx"],
      registryDependencies: ["lib/class-name.ts", "lib/use-element-event.ts", "lib/use-required-context.ts"],
    },
    vue: {
      files: ["vue/option-group-option.vue", "vue/option-group.vue"],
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
      required: false,
      oneOf: "name",
      description: "Visible name of the group: the question the options answer.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of a heading outside the group that names it.",
    },
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The options, and anything else that belongs in the fieldset after them.",
      vue: "default slot",
    },
    {
      name: "multiple",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Several choices, as checkboxes. Without it, one choice, as radios.",
    },
    {
      name: "value",
      type: "string | readonly string[]",
      required: false,
      description: "The chosen value (\"\" for none), or with multiple the checked values. Pass onValueChange with it.",
      vue: "v-model",
    },
    {
      name: "defaultValue",
      type: "string | readonly string[]",
      required: false,
      description: "The first choice, uncontrolled; a list with multiple. Rendered as checked in the server HTML.",
    },
    {
      name: "onValueChange",
      type: "(value: string | string[]) => void",
      required: false,
      description: "Called with the value the user picks, or with multiple every checked value in document order.",
      vue: "@update:model-value",
    },
    {
      name: "name",
      type: "string",
      required: false,
      description: "Form field name every input shares. Without multiple, generated when left out.",
    },
    {
      name: "hint",
      type: "string",
      required: false,
      description: "Help text below the legend, read with the group. Required with max.",
    },
    {
      name: "aria-describedby",
      type: "string",
      required: false,
      description: "Ids of more elements that describe the group.",
    },
    {
      name: "error",
      type: "string",
      required: false,
      description: "An error that applies now, such as one from the server. Shown under the legend and marks the inputs invalid.",
    },
    {
      name: "required",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "An option must be chosen before the form submits; with multiple, at least one box.",
    },
    {
      name: "requiredMessage",
      type: "AccessibleText",
      required: false,
      when: "without multiple",
      defaultValue: "\"Choose an option.\"",
      description: "Shown after a submit with nothing chosen. Word it after the question.",
    },
    {
      name: "min",
      type: "number",
      required: false,
      when: "multiple only",
      description: "Fewest boxes to check before the form submits.",
    },
    {
      name: "max",
      type: "number",
      required: false,
      when: "multiple only",
      description: "Most boxes to check. Needs a hint and rules out selectAll. One too many shows and announces the message.",
    },
    {
      name: "minMessage",
      type: "AccessibleText",
      required: false,
      when: "multiple only",
      defaultValue: "\"Select at least {min}.\"",
      description: "Shown when too few are checked; {min} is filled in.",
    },
    {
      name: "maxMessage",
      type: "AccessibleText",
      required: false,
      when: "multiple only",
      defaultValue: "\"Select no more than {max}.\"",
      description: "Shown when too many are checked; {max} is filled in.",
    },
    {
      name: "selectAll",
      type: "boolean",
      required: false,
      when: "multiple only",
      defaultValue: "false",
      description: "Adds a select-all checkbox, kept checked, unchecked or mixed. Hidden until the element runs.",
    },
    {
      name: "selectAllLabel",
      type: "AccessibleText",
      required: false,
      when: "multiple only",
      defaultValue: "\"Select all\"",
      description: "Name of the select-all checkbox.",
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
      description: "Lays the options out in a column or a row. The keys stay the same.",
    },
    {
      name: "disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Disables every input through the fieldset.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the <artui-option-group> host.",
      vue: "class",
    },
    {
      name: "Option.value",
      type: "string",
      required: true,
      description: "Submitted with the form and reported in the group's value. Unique in the group.",
    },
    {
      name: "Option.children",
      type: "AccessibleText | ReactElement",
      required: true,
      description: "The option's visible name.",
      vue: "default slot",
    },
    {
      name: "Option.description",
      type: "string",
      required: false,
      description: "Extra text below the name, read as the input's description and kept out of its name.",
    },
    {
      name: "Option.aria-describedby",
      type: "string",
      required: false,
      description: "Ids of more elements that describe this option.",
    },
    {
      name: "Option.disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Disables this option only. Select-all leaves it alone.",
    },
    {
      name: "Option.className",
      type: "string",
      required: false,
      description: "Class on the option's <label>.",
      vue: "class",
    },
  ],
  parts: [
    { key: "OptionGroup", react: "OptionGroup", vue: "OptionGroup" },
    {
      key: "Option",
      react: "OptionGroup.Option",
      vue: "OptionGroupOption",
      in: ["OptionGroup"],
      description: "One option: a radio, or a checkbox with multiple, in its label.",
    },
  ],
  element: {
    tag: "artui-option-group",
    attributes: [
      {
        name: "multiple",
        type: "boolean",
        required: false,
        description: "Several choices, from checkboxes. Without it, one choice, from radios.",
      },
      {
        name: "value",
        type: "string",
        required: false,
        description: "The checked radio's value, kept in step; with multiple, a JSON list the boxes follow.",
      },
      {
        name: "error",
        type: "string",
        required: false,
        description: "An error that applies now. Fills an empty [data-artui-error-message].",
      },
      {
        name: "required-message",
        type: "string",
        required: false,
        when: "without multiple",
        defaultValue: "\"Choose an option.\"",
        description: "Shown after a submit with nothing chosen.",
      },
      {
        name: "required",
        type: "boolean",
        required: false,
        when: "multiple only",
        description: "At least one box must be checked. Without multiple, put required on the radios.",
      },
      {
        name: "min",
        type: "number",
        required: false,
        when: "multiple only",
        description: "Fewest boxes to check.",
      },
      {
        name: "max",
        type: "number",
        required: false,
        when: "multiple only",
        description: "Most boxes to check.",
      },
      {
        name: "min-message",
        type: "string",
        required: false,
        when: "multiple only",
        defaultValue: "\"Select at least {min}.\"",
        description: "Shown when too few are checked.",
      },
      {
        name: "max-message",
        type: "string",
        required: false,
        when: "multiple only",
        defaultValue: "\"Select no more than {max}.\"",
        description: "Shown when too many are checked.",
      },
      {
        name: "variant",
        type: "\"cards\"",
        required: false,
        description: "Each option a bordered card. Left out: a plain list.",
      },
      {
        name: "orientation",
        type: "\"vertical\" | \"horizontal\"",
        required: false,
        defaultValue: "\"vertical\"",
        description: "Layout only.",
      },
    ],
    markup: [
      {
        element: "<fieldset>",
        placement: "direct child",
        required: true,
        needsOneOf: ["<legend> as first child", "aria-labelledby"],
        description: "The group.",
      },
      {
        element: "<input type=\"radio\">",
        placement: "in <fieldset>, in its <label>",
        required: true,
        when: "without multiple",
        needs: ["value", "name", "<label>"],
        description: "One per option, all with the same name.",
      },
      {
        element: "<input type=\"checkbox\">",
        placement: "in <fieldset>, with its <label>",
        required: true,
        when: "multiple only",
        needs: ["value", "<label>"],
        description: "One per option.",
      },
      {
        element: "[data-artui-hint]",
        placement: "in <fieldset>, after the legend",
        required: false,
        description: "Help text, added to the fieldset's aria-describedby.",
      },
      {
        element: "[data-artui-error-message]",
        placement: "in <fieldset>, after the legend",
        required: false,
        description: "An error that applies now; needed with error. Its text marks the group invalid.",
      },
      {
        element: "[data-artui-validation-message]",
        placement: "in <fieldset>, after the legend",
        required: false,
        description: "Where the element writes the required, min or max message. Added when missing.",
      },
      {
        element: "[data-artui-description]",
        placement: "in an option's label or row",
        required: false,
        description: "An option's description, added to its input's aria-describedby.",
      },
      {
        element: "[data-artui-select-all]",
        placement: "in <fieldset>",
        required: false,
        when: "multiple only",
        description: "The label around the select-all checkbox. Hidden until the element runs.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The options are a <fieldset> named by its <legend>, so screen readers say the question with each answer. A description and the hint are tied with aria-describedby. The element reports a fieldset without a group name and a description read as part of an option's name.",
    },
    {
      wcag: "2.1.1",
      description:
        "Native inputs: Tab reaches the group, the arrow keys move between radios and check them, Space checks. The element reports radios that do not share one name, which breaks the arrow keys.",
    },
    {
      wcag: "3.3.1",
      description:
        "After a failed submit, or with an error passed in, the inputs get aria-invalid=\"true\" and the visible message joins the fieldset's aria-describedby; it is linked only while it shows. With multiple, a group with too few or too many boxes carries a custom validity message on its first enabled box, so the browser blocks the submit, focuses it and says why.",
    },
    {
      wcag: "3.3.2",
      description: "With max, React and Vue require a hint that says the limit up front; the element warns about a limit without one.",
    },
    {
      wcag: "4.1.2",
      description:
        "Every input is named by its <label>. Select-all's mixed state is the native indeterminate property. The element reports an unlabelled input, duplicate values, interactive content inside a label and inputs of the wrong type for the mode.",
    },
    {
      wcag: "4.1.3",
      description:
        "With multiple, one box too many, or leaving the group with too few after a change, announces the message through a polite live region. On submit the browser's own report speaks instead.",
    },
    {
      wcag: "2.5.8",
      description: "Each option's label is at least 44 pixels tall, and in cards the whole card is the target.",
    },
    {
      wcag: "2.4.7",
      description:
        "The focused input, or the focused card, shows var(--artui-focus-ring). Radios use :focus, because Safari stops matching :focus-visible after an arrow key.",
    },
  ],
  examples: [
    {
      name: "One choice",
      description: "Radios, required in a form.",
      code: `<OptionGroup legend="Delivery" name="delivery" required>
  <OptionGroup.Option value="standard">Standard</OptionGroup.Option>
  <OptionGroup.Option value="express">Express</OptionGroup.Option>
  <OptionGroup.Option value="pickup">Pick up in a shop</OptionGroup.Option>
</OptionGroup>`,
    },
    {
      name: "Several choices with a limit",
      description:
        "multiple makes checkboxes. max needs a hint. The boxes stay enabled at the limit: ticking one too many shows and announces the message.",
      code: `const [toppings, setToppings] = useState<string[]>([]);
<OptionGroup legend="Toppings" multiple name="toppings" hint="Choose up to 2." max={2} value={toppings} onValueChange={setToppings}>
  <OptionGroup.Option value="cheese">Cheese</OptionGroup.Option>
  <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
  <OptionGroup.Option value="olives">Olives</OptionGroup.Option>
</OptionGroup>`,
    },
    {
      name: "Cards",
      description: "Each option a card with a description; the whole card is clickable.",
      code: `<OptionGroup legend="Share how" variant="cards" value={mode} onValueChange={setMode}>
  <OptionGroup.Option value="copy" description="They get their own copy to change.">Copy</OptionGroup.Option>
  <OptionGroup.Option value="linked" description="They see your changes.">Linked</OptionGroup.Option>
</OptionGroup>`,
    },
    {
      name: "Select all",
      description: "With multiple: a select-all checkbox the element keeps checked, unchecked or mixed. It ticks only enabled boxes.",
      code: `<OptionGroup legend="Wishes to take over" multiple name="wishes" selectAll required>
  <OptionGroup.Option value="12">Wool socks</OptionGroup.Option>
  <OptionGroup.Option value="13">Teapot</OptionGroup.Option>
  <OptionGroup.Option value="14" disabled description="Already on your list">Board game</OptionGroup.Option>
</OptionGroup>`,
    },
    {
      name: "Vue",
      description:
        "Import OptionGroup from option-group.vue and OptionGroupOption from option-group-option.vue. v-model holds a string, or with multiple a list. vue-tsc rejects a group without legend or aria-labelledby, a prop of the other mode, max without hint, and select-all next to max.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import OptionGroup from '@/components/ui/vue/option-group.vue';
import OptionGroupOption from '@/components/ui/vue/option-group-option.vue';

const delivery = ref('standard');
const toppings = ref<string[]>([]);
</script>

<template>
  <OptionGroup v-model="delivery" legend="Delivery">
    <OptionGroupOption value="standard" description="3 to 5 working days">Standard</OptionGroupOption>
    <OptionGroupOption value="express">Express</OptionGroupOption>
  </OptionGroup>
  <OptionGroup v-model="toppings" legend="Toppings" multiple :max="2" hint="Choose up to 2.">
    <OptionGroupOption value="cheese">Cheese</OptionGroupOption>
    <OptionGroupOption value="ham">Ham</OptionGroupOption>
  </OptionGroup>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the fieldset yourself and import option-group-element.ts once. The same markup works in Svelte and Angular. Radios without multiple, checkboxes with it. Mark the hint with data-artui-hint, the error with data-artui-error-message, descriptions with data-artui-description and the select-all label with data-artui-select-all. Listen for artui-change (detail.value).",
      code: `<artui-option-group multiple max="2">
  <fieldset>
    <legend>Toppings</legend>
    <p data-artui-hint>Choose up to 2.</p>
    <label><input type="checkbox" name="toppings" value="cheese"> Cheese</label>
    <label>
      <input type="checkbox" name="toppings" value="ham" aria-labelledby="ham-title">
      <span id="ham-title">Ham</span>
      <span data-artui-description>From the farm</span>
    </label>
  </fieldset>
</artui-option-group>`,
    },
    {
      name: "A single checkbox",
      description:
        "One checkbox on its own, such as accepting terms, needs no component: required blocks the submit with the browser's message, the <label> names it, and aria-describedby ties a hint or a server error to it. Keep links out of the label.",
      code: `<input type="checkbox" id="terms" name="terms" required aria-describedby="terms-hint">
<label for="terms">I accept the terms of use</label>
<p id="terms-hint">Read the <a href="/terms">terms of use</a>.</p>`,
    },
  ],
  related: ["Select", "Scheme"],
  donts: [
    {
      code: `<OptionGroup legend="Country">{countries.map(…)}</OptionGroup>`,
      reason:
        "More than seven radios take long to scan. Use a <select> (or a combobox for long lists); the element warns in development.",
    },
    {
      code: `<OptionGroup legend="Toppings" multiple max={3}>…</OptionGroup>`,
      reason:
        "A limit nobody is told about. A compile error in React and Vue: max needs a hint that says the limit before the user starts.",
    },
    {
      code: `<OptionGroup legend="Delivery" min={1}>…</OptionGroup>`,
      reason: "min counts boxes, so it needs multiple. A compile error in React and Vue; reported in development in plain HTML.",
    },
    {
      code: `<label><input type="radio" name="d" value="pickup"> Pick up (<a href="/shops">shops</a>)</label>`,
      reason:
        "A link inside a label: a press on it also checks the input, and its text becomes part of the input's name. Put the link after the group. The element reports it.",
    },
    {
      code: `<input type="checkbox" name="toppings" value="ham" required>`,
      reason:
        "required on one box of a group means that very box must be ticked. To ask for at least one choice, put required on the group. The element warns about it.",
    },
  ],
};
