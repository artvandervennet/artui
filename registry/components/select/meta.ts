import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Select",
  description:
    "The <artui-select> custom element wraps a native <select>, which stays the form control and holds the selection. Single mode keeps the styled native <select> and only checks how it is used. Multi mode (<select multiple>) draws a field with removable chips, a trigger and a listbox in the element's shadow root, writes every change back to the options and announces it through a polite live region; the native <select multiple> shows until the script runs and still submits with its form. A <label for> inside the host sits above the select, or above the field in multi mode, where it names the trigger and a click on it focuses the trigger; the React and Vue layers render it from label, or in multi mode from the Control text. In React a select without an accessible name is a type error, and in Vue a single select without one; in development the element reports missing names, missing or blank options, unnamed groups, duplicate values and a remove-label without {label} in every framework.",
  status: "stable",
  files: ["select-element.ts", "select-styles.ts", "select-view.ts", "select.css"],
  frameworks: {
    react: { files: ["react/select.tsx"], registryDependencies: ["lib/use-element-event.ts"] },
    vue: { files: ["vue/select-content.vue", "vue/select-control.vue", "vue/select-group.vue", "vue/select-option.vue", "vue/select.vue"] },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom.ts", "lib/live-region.ts", "lib/roving-focus.ts", "lib/shadow.ts", "lib/visually-hidden.ts", "lib/wcag.ts"],
  props: [
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "Options and groups; with multiple, Control and Content.",
      vue: "default slot",
    },
    {
      name: "label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      when: "without multiple",
      description: "Visible label, rendered as a <label> above the select.",
    },
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      when: "without multiple",
      description: "Name without a visible label.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      when: "without multiple",
      description: "Id of the element that names the select.",
    },
    {
      name: "multiple",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Lets the user pick several options, as removable chips in a field.",
    },
    {
      name: "value",
      type: "string | readonly string[]",
      required: false,
      description: "The selected value, controlled; an array with multiple.",
      vue: "v-model",
    },
    {
      name: "defaultValue",
      type: "string | readonly string[]",
      required: false,
      description: "The first selection, uncontrolled; an array with multiple.",
    },
    {
      name: "onValueChange",
      type: "(value: string | readonly string[]) => void",
      required: false,
      description: "Called when the user changes the selection, with the values in option order.",
      vue: "@update:model-value",
      vueType: "(value: string | string[]) => void",
    },
    {
      name: "name",
      type: "string",
      required: false,
      description: "Name of the native <select>, so the selection submits with its form.",
    },
    {
      name: "disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Disables the select, its chips and buttons.",
    },
    {
      name: "open",
      type: "boolean",
      required: false,
      when: "multiple only",
      description: "Whether the listbox is open, controlled.",
      vue: "v-model:open",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      required: false,
      when: "multiple only",
      description: "Called when the user opens or closes the listbox.",
      vue: "@update:open",
    },
    {
      name: "className",
      type: "string",
      required: false,
      when: "without multiple",
      description: "Class on the native <select>.",
      only: "react",
    },
    {
      name: "class",
      type: "string",
      required: false,
      description: "Class on the native <select>; other attributes go there too.",
      only: "vue",
    },
    {
      name: "Control.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name without a visible label.",
    },
    {
      name: "Control.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the field.",
    },
    {
      name: "Control.children",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Visible label, rendered as a <label> above the field.",
      vue: "default slot",
    },
    {
      name: "Control.placeholder",
      type: "string",
      required: false,
      defaultValue: '"Select options"',
      description: "Text in the field while nothing is selected.",
    },
    {
      name: "Control.removeLabel",
      type: "(label: string) => string",
      required: false,
      defaultValue: "(label) => `Remove ${label}`",
      description: "Name of each chip's remove button; called once with \"{label}\", so only wrap it in text.",
    },
    {
      name: "Control.showClearAll",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Shows a clear-all button while an option is selected.",
    },
    {
      name: "Control.clearAllLabel",
      type: "string",
      required: false,
      defaultValue: '"Clear all selections"',
      description: "Name of the clear-all button.",
    },
    {
      name: "Control.className",
      type: "string",
      required: false,
      description: "Class on <artui-select>; style the field with ::part(control).",
      vue: "class",
    },
    {
      name: "Content.children",
      type: "ReactNode",
      required: true,
      description: "The options and groups.",
      vue: "default slot",
    },
    {
      name: "Content.className",
      type: "string",
      required: false,
      description: "Not rendered; style the listbox with ::part(listbox).",
      only: "react",
    },
    {
      name: "Option.value",
      type: "string",
      required: true,
      description: "Value of the option; unique in the select.",
    },
    {
      name: "Option.children",
      type: "ReactNode",
      required: true,
      description: "Visible label; not blank.",
      vue: "default slot",
    },
    {
      name: "Option.disabled",
      type: "boolean",
      required: false,
      description: "Disables the option.",
    },
    {
      name: "Option.className",
      type: "string",
      required: false,
      description: "Class on the native <option>; with multiple, style rows with ::part(option).",
      vue: "class",
    },
    {
      name: "Group.label",
      type: "string",
      required: true,
      description: "Name of the group; not empty.",
    },
    {
      name: "Group.children",
      type: "ReactNode",
      required: true,
      description: "The options in the group.",
      vue: "default slot",
    },
    {
      name: "Group.disabled",
      type: "boolean",
      required: false,
      description: "Disables every option in the group.",
    },
    {
      name: "Group.className",
      type: "string",
      required: false,
      description: "Class on the native <optgroup>.",
      vue: "class",
    },
  ],
  parts: [
    { key: "Select", react: "Select", vue: "Select" },
    {
      key: "Control",
      react: "Select.Control",
      vue: "SelectControl",
      in: ["Select"],
      when: "multiple only",
      description: "Names the field and sets its placeholder and buttons. Renders nothing itself.",
    },
    {
      key: "Content",
      react: "Select.Content",
      vue: "SelectContent",
      in: ["Select"],
      when: "multiple only",
      description: "Holds the options of a multiple select.",
    },
    { key: "Group", react: "Select.Group", vue: "SelectGroup", in: ["Select", "Content"] },
    { key: "Option", react: "Select.Option", vue: "SelectOption", in: ["Select", "Content", "Group"] },
  ],
  element: {
    tag: "artui-select",
    attributes: [
      {
        name: "open",
        type: "boolean",
        required: false,
        when: "multiple only",
        description: "Opens the listbox; follows the user's opens and closes.",
      },
      {
        name: "placeholder",
        type: "string",
        required: false,
        when: "multiple only",
        defaultValue: '"Select options"',
        description: "Text in the field while nothing is selected.",
      },
      {
        name: "show-clear-all",
        type: "boolean",
        required: false,
        when: "multiple only",
        description: "Shows a clear-all button while an option is selected.",
      },
      {
        name: "clear-all-label",
        type: "string",
        required: false,
        when: "multiple only",
        defaultValue: '"Clear all selections"',
        description: "Name of the clear-all button.",
      },
      {
        name: "remove-label",
        type: "string",
        required: false,
        when: "multiple only",
        defaultValue: '"Remove {label}"',
        description: "Name of each chip's remove button, with {label} for the option.",
      },
    ],
    markup: [
      {
        element: "<select>",
        placement: "direct child",
        required: true,
        needsOneOf: ["aria-label", "aria-labelledby", "<label for>"],
        description: "The form control; add multiple for chips.",
      },
      {
        element: "<label for>",
        placement: "direct child",
        required: false,
        description: "Visible label; sits above the select or field.",
      },
      {
        element: "<optgroup>",
        placement: "in <select>",
        required: false,
        needs: ["label"],
        description: "A named group of options.",
      },
      {
        element: "<option>",
        placement: "in <select> or <optgroup>",
        required: true,
        needs: ["value", "text"],
        description: "One choice; its value is unique.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "Multi mode shows the selection as chips with named remove buttons. Each group is a named role=\"group\".",
    },
    {
      wcag: "2.1.1",
      description:
        "Single mode is the native select. Multi mode has arrow keys, Home, End, typeahead, and Space or Enter to toggle.",
    },
    {
      wcag: "2.4.3",
      description:
        "Opening the listbox focuses its first enabled option; Escape returns focus to the trigger.",
    },
    {
      wcag: "2.4.7",
      description:
        "The select, chips, buttons and options show an outline on :focus-visible.",
    },
    {
      wcag: "2.5.5",
      description:
        "The native select and the multi-mode field are at least 44 px high.",
    },
    {
      wcag: "2.5.3",
      description:
        "In development the element reports a <select> with both a <label> and aria-label.",
    },
    {
      wcag: "3.2.2",
      description:
        "Toggling an option keeps the listbox open and focus on the option.",
    },
    {
      wcag: "4.1.2",
      description:
        "Single mode is the native select. Multi mode exposes a listbox trigger, a multiselectable listbox and selected options.",
    },
    {
      wcag: "4.1.3",
      description:
        "A polite live region announces each change, such as \"Belgium added, 2 selected\".",
    },
    {
      wcag: "1.4.11",
      description:
        "The field's edge is --artui-control-border, 3.7:1 on the default background, and the caret follows a token instead of a fixed grey. In forced-colors mode the borders, caret and selected state use system colors.",
    },
  ],
  examples: [
    {
      name: "Single mode",
      description: "Native <select> with a visible label and option groups.",
      code: `<Select label="Country" name="country" onValueChange={setCountry}>
  <Select.Group label="Benelux">
    <Select.Option value="be">Belgium</Select.Option>
    <Select.Option value="nl">Netherlands</Select.Option>
  </Select.Group>
  <Select.Option value="fr">France</Select.Option>
</Select>`,
    },
    {
      name: "Multi mode: basic uncontrolled",
      description: "A field with removable chips and a listbox, drawn by the element over a <select multiple>.",
      code: `<Select multiple defaultValue={["be"]} onValueChange={setCountries}>
  <Select.Control aria-label="Countries" />
  <Select.Content>
    <Select.Option value="be">Belgium</Select.Option>
    <Select.Option value="nl">Netherlands</Select.Option>
    <Select.Option value="fr" disabled>France</Select.Option>
  </Select.Content>
</Select>`,
    },
    {
      name: "Multi mode: with groups",
      description: "Options organised into accessible groups.",
      code: `<Select multiple defaultValue={["be"]} onValueChange={setCountries}>
  <Select.Control aria-label="Countries" />
  <Select.Content>
    <Select.Group label="Benelux">
      <Select.Option value="be">Belgium</Select.Option>
      <Select.Option value="nl">Netherlands</Select.Option>
      <Select.Option value="lu">Luxembourg</Select.Option>
    </Select.Group>
    <Select.Group label="Other">
      <Select.Option value="fr">France</Select.Option>
      <Select.Option value="de">Germany</Select.Option>
    </Select.Group>
  </Select.Content>
</Select>`,
    },
    {
      name: "Multi mode: with clear-all",
      description: "Clear-all button lets users remove all chips at once.",
      code: `<Select multiple defaultValue={["be", "nl"]} onValueChange={setCountries}>
  <Select.Control aria-label="Countries" showClearAll clearAllLabel="Clear all countries" />
  <Select.Content>
    <Select.Option value="be">Belgium</Select.Option>
    <Select.Option value="nl">Netherlands</Select.Option>
    <Select.Option value="fr">France</Select.Option>
  </Select.Content>
</Select>`,
    },
    {
      name: "Multi mode: controlled",
      description: "External state holds the selection. onValueChange lists the selected values in option order.",
      code: `const [countries, setCountries] = useState<readonly string[]>(['be']);

<Select multiple value={countries} onValueChange={setCountries}>
  <Select.Control aria-label="Countries" />
  <Select.Content>
    <Select.Option value="be">Belgium</Select.Option>
    <Select.Option value="nl">Netherlands</Select.Option>
  </Select.Content>
</Select>`,
    },
    {
      name: "Multi mode: custom remove label (i18n)",
      description:
        "Translate the remove-button name. removeLabel is called once with the text {label} and the result becomes the remove-label template, so build a plain string around label.",
      code: `<Select multiple defaultValue={["be"]} onValueChange={setCountries}>
  <Select.Control
    aria-label="Pays"
    removeLabel={(label) => \`Supprimer \${label}\`}
  />
  <Select.Content>
    <Select.Option value="be">Belgique</Select.Option>
  </Select.Content>
</Select>`,
    },
    {
      name: "Vue",
      description:
        "Import the parts from the Vue layer files the CLI writes (select.vue, select-option.vue, select-group.vue, select-control.vue, select-content.vue). v-model holds a string in single mode and an array in multi mode; v-model:open holds the multi-mode listbox. class on Select goes to the <select>. vue-tsc rejects a single select without exactly one of label, aria-label or aria-labelledby, a name on a multi Select, and a v-model of the wrong type for the mode. A SelectControl without a name compiles, because a slot cannot be required; the element reports it in development. No isCustomElement setting is needed.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Select from '@/components/ui/vue/select.vue';
import SelectContent from '@/components/ui/vue/select-content.vue';
import SelectControl from '@/components/ui/vue/select-control.vue';
import SelectOption from '@/components/ui/vue/select-option.vue';

const country = ref('be');
const countries = ref<string[]>(['be']);
</script>

<template>
  <Select v-model="country" label="Country">
    <SelectOption value="be">Belgium</SelectOption>
    <SelectOption value="nl">Netherlands</SelectOption>
  </Select>

  <Select v-model="countries" multiple name="countries">
    <SelectControl aria-label="Countries" show-clear-all />
    <SelectContent>
      <SelectOption value="be">Belgium</SelectOption>
      <SelectOption value="nl">Netherlands</SelectOption>
    </SelectContent>
  </Select>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Wrap one native <select> in <artui-select> and import select-element.ts once in your bundle. The same markup works in Svelte and Angular templates; in Svelte write the remove-label template as a string expression, remove-label={'Remove {label}'}, because Svelte reads braces as an expression. Name the <select> with aria-label, aria-labelledby or a <label for>; a <label> written inside <artui-select> sits above the select, and in multi mode above the field. A single <select> stays the native control. With multiple, the native list shows until the script runs; the element then draws the field and listbox, and the <select> keeps submitting with its form. Host attributes, multiple only: open, placeholder, show-clear-all, clear-all-label and remove-label (a template with {label}). Events: input and change on the <select> after every change, and artui-open-change on the host, detail { open: boolean }, when the user opens or closes the listbox. Script that sets option.selected should dispatch change on the <select> so the element redraws.",
      code: `<artui-select>
  <label for="country">Country</label>
  <select id="country" name="country">
    <option value="be">Belgium</option>
    <option value="nl">Netherlands</option>
  </select>
</artui-select>

<artui-select placeholder="Pick countries" show-clear-all remove-label="Remove {label}">
  <select multiple name="countries" aria-label="Countries">
    <optgroup label="Benelux">
      <option value="be" selected>Belgium</option>
      <option value="nl">Netherlands</option>
    </optgroup>
    <option value="fr" disabled>France</option>
  </select>
</artui-select>`,
    },
  ],
  related: ["DropdownMenu"],
  donts: [
    {
      code: `<Select onValueChange={noop}>
  <Select.Option value="be">Belgium</Select.Option>
</Select>`,
      reason:
        "Single mode with no accessible name. A type error in React and Vue: label, aria-label or aria-labelledby is required so screen reader users know what the control is for.",
    },
    {
      code: `<Select.Control />`,
      reason:
        "No accessible name on Control. A type error in React: every multi-mode Control must have aria-label, aria-labelledby, or children. Vue's SelectControl cannot require its slot, so there the element reports the missing name in development.",
    },
    {
      code: `<Select.Content>{false}</Select.Content>`,
      reason:
        "No options. In development the element reports \"The <select> has no options\" (WCAG 1.3.1). A listbox with no options gives keyboard and screen reader users nothing to interact with.",
    },
    {
      code: `<Select.Option value="x">{"  "}</Select.Option>`,
      reason:
        "Whitespace-only label. In development the element reports an option without text (WCAG 1.3.1). Screen readers announce nothing useful for this option.",
    },
    {
      code: `<Select.Option value="x">A</Select.Option>
<Select.Option value="x">B</Select.Option>`,
      reason:
        "Duplicate value. In development the element reports it (WCAG 4.1.2). Duplicate values make the selection ambiguous for the form and for assistive technology.",
    },
    {
      code: `<Select.Group label="">
  <Select.Option value="be">Belgium</Select.Option>
</Select.Group>`,
      reason:
        "Empty group label. This compiles, but in development the element reports an <optgroup> without a label (WCAG 1.3.1). Screen readers cannot identify the group.",
    },
    {
      code: `<Select.Control aria-label="Countries" removeLabel={() => "Remove"} />`,
      reason:
        "Every remove button would get the same name. The result has no {label}, so the element reports it in development (WCAG 4.1.2).",
    },
    {
      code: `<Select aria-label="Country">
  <Select.Control aria-label="Country" />
</Select>`,
      reason:
        "Select.Control and Select.Content belong to multi mode. This compiles, but Select.Control throws when it renders outside <Select multiple>, as SelectControl and SelectContent do in Vue. In single mode put Option and Group directly in the root.",
    },
  ],
};
