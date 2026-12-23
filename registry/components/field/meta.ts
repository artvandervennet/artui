import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Field",
  description:
    "The <artui-field> custom element ties one <label>, an optional hint, an error message and one form control together, in that order: the error sits above the control, so it is seen and read before the user types. All four are page markup that works without script; the element fills in missing ids and for, lists the hint (and the error while one shows) in the control's aria-describedby, and keeps aria-invalid in step. Errors come from the app (the error attribute or prop, such as a server response) or, with validation on, from the control's own constraints: shown once the user leaves an edited field or submits, updated while they correct it and cleared as soon as it is valid, with a message per failed check. A NumberField or FileUpload inside checks its own input and sets its validity; those errors show with or without validation. On a failed submit the first invalid control gets focus. A required field gets an asterisk that screen readers skip; marker=\"optional\" marks optional fields instead. With counter, a count against maxlength shows and is announced near the limit. It wraps a plain input, select or textarea, or an artui Password, Datepicker, Select, NumberField or FileUpload. In React and Vue a missing or placeholder label is a compile error; in development the element reports a missing or extra control, a radio group, a missing or empty label, a placeholder used as the label, an aria-label that hides the label, double labels, id clashes and nested fields, and warns about personal-data inputs without autocomplete and an error message written after the control.",
  status: "beta",
  files: ["field-element.ts", "field.css"],
  frameworks: {
    react: { files: ["react/field.tsx"] },
    vue: { files: ["vue/field.vue"] },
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
      required: true,
      description: "Visible label, rendered as a <label> and pointed at the control.",
    },
    {
      name: "children",
      type: "ReactNode | ((control: FieldControlProps) => ReactNode)",
      required: true,
      description: "The control. A function gets the ids to spread on it, so the server HTML is complete.",
      vue: "default slot",
      vueType: "slot with { control }",
    },
    {
      name: "hint",
      type: "ReactNode",
      required: false,
      description: "Help text, listed in the control's aria-describedby.",
      vueType: "string",
    },
    {
      name: "error",
      type: "string",
      required: false,
      description: "An error from the app; wins over a validation message.",
    },
    {
      name: "validate",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Shows the control's own validation messages instead of the browser bubble. Always on for a NumberField or FileUpload.",
    },
    {
      name: "messages",
      type: "Partial<Record<ValidityFlag, AccessibleText>>",
      required: false,
      description: "A message per failed check, such as valueMissing; else the browser's.",
      vueType: "Partial<Record<ValidityFlag, string>>",
    },
    {
      name: "marker",
      type: "\"required\" | \"optional\" | \"none\"",
      required: false,
      defaultValue: "\"required\"",
      description: "Which fields get a mark after the label.",
    },
    {
      name: "requiredMark",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"*\"",
      description: "The mark after a required field's label; screen readers skip it.",
      vueType: "string",
    },
    {
      name: "optionalText",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"(optional)\"",
      description: "The text after an optional field's label, with marker=\"optional\".",
      vueType: "string",
    },
    {
      name: "errorLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Error:\"",
      description: "What screen readers say for the mark before an error.",
      vueType: "string",
    },
    {
      name: "counter",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Shows a count against the control's maxLength.",
    },
    {
      name: "counterText",
      type: "string",
      required: false,
      defaultValue: "\"{count}/{max}\"",
      description: "The visible count, with {count}, {max} and {remaining}.",
    },
    {
      name: "counterMessage",
      type: "string",
      required: false,
      defaultValue: "\"{remaining} characters left\"",
      description: "Announced near and at the limit, with the same tokens.",
    },
    {
      name: "id",
      type: "string",
      required: false,
      description: "Id of the control; generated when left out.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-field>.",
    },
  ],
  element: {
    tag: "artui-field",
    attributes: [
      {
        name: "validation",
        type: "boolean",
        required: false,
        description: "Shows the control's own validation messages. Always on for <artui-number-field> and <artui-file-upload>.",
      },
      {
        name: "error",
        type: "string",
        required: false,
        description: "An error from the app; wins over a validation message.",
      },
      {
        name: "value-missing-message",
        type: "string",
        required: false,
        description: "Message when a required control is empty.",
      },
      {
        name: "type-mismatch-message",
        type: "string",
        required: false,
        description: "Message when the value is not of its type, such as an email.",
      },
      {
        name: "pattern-mismatch-message",
        type: "string",
        required: false,
        description: "Message when the value does not match pattern.",
      },
      {
        name: "too-short-message",
        type: "string",
        required: false,
        description: "Message when the value is shorter than minlength.",
      },
      {
        name: "too-long-message",
        type: "string",
        required: false,
        description: "Message when the value is longer than maxlength.",
      },
      {
        name: "range-underflow-message",
        type: "string",
        required: false,
        description: "Message when the value is below min.",
      },
      {
        name: "range-overflow-message",
        type: "string",
        required: false,
        description: "Message when the value is above max.",
      },
      {
        name: "step-mismatch-message",
        type: "string",
        required: false,
        description: "Message when the value is off the step.",
      },
      {
        name: "bad-input-message",
        type: "string",
        required: false,
        description: "Message when the browser cannot read the value, such as half a date.",
      },
      {
        name: "marker",
        type: "\"required\" | \"optional\" | \"none\"",
        required: false,
        defaultValue: "\"required\"",
        description: "Which fields get a mark after the label.",
      },
      {
        name: "counter",
        type: "boolean",
        required: false,
        description: "Shows a count against the control's maxlength.",
      },
      {
        name: "counter-text",
        type: "string",
        required: false,
        defaultValue: "\"{count}/{max}\"",
        description: "The visible count, with {count}, {max} and {remaining}.",
      },
      {
        name: "counter-message",
        type: "string",
        required: false,
        defaultValue: "\"{remaining} characters left\"",
        description: "Announced near and at the limit, with the same tokens.",
      },
    ],
    markup: [
      {
        element: "<label>",
        placement: "direct child",
        required: true,
        needs: ["text"],
        description: "The label; the element sets its for when missing.",
      },
      {
        element: "<input>, <select> or <textarea>",
        placement: "any depth",
        required: true,
        description: "The one control; hidden inputs and buttons don't count.",
      },
      {
        element: "[data-artui-hint]",
        placement: "direct child",
        required: false,
        description: "Help text, listed in the control's aria-describedby.",
      },
      {
        element: "[data-artui-error-message]",
        placement: "direct child",
        required: false,
        description: "Where errors show; added when missing. Text you write in it is an error from the app.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The label is a real <label for>, and the hint and error are tied to the control through aria-describedby: the hint always, the error only while it shows, after ids already there. The element reports a missing or extra control, a radio or checkbox group (use <fieldset> and <legend>), a label for that points elsewhere, an id used twice and a field inside a field.",
    },
    {
      wcag: "1.3.2",
      description:
        "Label, hint, error message and control follow in that order in the DOM and on screen, so the error is read before the control. The element adds a missing error message there, and warns in development about one written after the control.",
    },
    {
      wcag: "1.3.5",
      description: "In development the element warns about email, phone, name, address and postal-code inputs without autocomplete.",
    },
    {
      wcag: "1.4.1",
      description:
        "Required fields carry an asterisk and errors a mark read as \"Error:\", not colour alone. The asterisk is hidden from screen readers, which hear \"required\" from the control.",
    },
    {
      wcag: "2.4.3",
      description:
        "On a failed submit the first invalid control of the form gets focus, across every field, also in a novalidate form; its error is read with it.",
    },
    {
      wcag: "3.3.1",
      description:
        "Errors show as text above the control and set aria-invalid=\"true\"; aria-invalid is \"false\" otherwise, so an untouched required field is not announced as invalid.",
    },
    {
      wcag: "3.3.2",
      description:
        "React and Vue require a label that is not empty or a placeholder word. The element reports a field without a label, a placeholder used as the label and an empty or generic label.",
    },
    {
      wcag: "3.3.3",
      description: "Every validation message can be set per failed check, so it can say how to fix the problem in the page's language.",
    },
    {
      wcag: "4.1.2",
      description: "The element reports an aria-label that hides the visible label, and a control named by two labels.",
    },
    {
      wcag: "4.1.3",
      description:
        "An error that appears when the user leaves the field, or that the app sets later, is announced once through a polite live region, half a second later and with the label; never on each keystroke, and not when focus moves to the field. The count is announced when 20% is left and at the limit.",
    },
  ],
  examples: [
    {
      name: "Basic",
      description: "A label, a hint and a control. The asterisk follows from required.",
      code: `<Field label="Email" hint="We only use it to send the receipt.">
  <input type="email" name="email" autoComplete="email" required />
</Field>`,
    },
    {
      name: "Validation with your own messages",
      description:
        "With validate, the field shows the message for the failed check once the user leaves the field or submits, and focuses the first invalid control on submit. Messages per check can be translated and say how to fix it.",
      code: `<Field
  label="Email"
  validate
  messages={{
    valueMissing: 'Enter your email address.',
    typeMismatch: 'Enter an email address like name@example.com.',
  }}
>
  <input type="email" name="email" autoComplete="email" required />
</Field>`,
    },
    {
      name: "An error from the server",
      description: "Set error after a failed request. It wins over validation messages and marks the control invalid at once.",
      code: `const [errors, setErrors] = useState<Record<string, string>>({});
<Field label="Email" error={errors.email}>
  <input type="email" name="email" autoComplete="email" />
</Field>`,
    },
    {
      name: "Around an artui Password",
      description:
        "A function child gets the label's id, so Password is named by the field's label and renders no label of its own.",
      code: `<Field label="Password" hint="At least 12 characters.">
  {(control) => <Password {...control} autoComplete="new-password" minLength={12} />}
</Field>`,
    },
    {
      name: "Count against maxlength",
      description: "The count shows in ::part(counter) and is announced when 20% is left and at the limit.",
      code: `<Field label="Bio" counter counterMessage="{remaining} characters left">
  <textarea name="bio" maxLength={200} />
</Field>`,
    },
    {
      name: "Vue",
      description:
        "Import Field from field.vue, the Vue layer file the CLI writes; it imports the element. The default slot passes control, the attributes to v-bind on the control. vue-tsc rejects a Field without a label or with a placeholder label.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';

const email = ref('');
const errors = ref<Record<string, string>>({});
</script>

<template>
  <Field v-slot="{ control }" label="Email" :error="errors.email" validate>
    <input v-bind="control" v-model="email" type="email" name="email" autocomplete="email" required>
  </Field>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the parts yourself and import field-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Write them in this order: label, hint, error message, control. Mark the hint with data-artui-hint and the error with data-artui-error-message. Host attributes: validation, error, value-missing-message (and the other *-message attributes), marker, counter, counter-text, counter-message. Set the wording of the marks with --artui-field-required-mark, --artui-field-optional-text and --artui-field-error-label.",
      code: `<artui-field validation value-missing-message="Enter your email address.">
  <label for="email">Email</label>
  <p data-artui-hint>We only use it to send the receipt.</p>
  <p data-artui-error-message></p>
  <input id="email" name="email" type="email" autocomplete="email" required>
</artui-field>`,
    },
  ],
  related: ["Password", "Datepicker", "Select", "NumberField", "FileUpload"],
  donts: [
    {
      code: `<Field label="">
  <input type="email" />
</Field>`,
      reason: "No label. A compile error in React and Vue. In plain HTML the element reports a field without a label (WCAG 3.3.2).",
    },
    {
      code: `<artui-field>
  <input type="email" placeholder="Email">
</artui-field>`,
      reason:
        "A placeholder is not a label: it disappears once the user types. In development the element reports it (WCAG 3.3.2).",
    },
    {
      code: `<artui-field>
  <label for="small">Size</label>
  <input type="radio" id="small" name="size" value="s">
  <input type="radio" name="size" value="l" aria-label="Large">
</artui-field>`,
      reason:
        "Radio buttons and a set of checkboxes are a group: use <fieldset> with a <legend>. In development the element reports it (WCAG 1.3.1).",
    },
    {
      code: `<Field label="Password">
  <Password label="Password" autoComplete="current-password" />
</Field>`,
      reason:
        "Two labels: the input is named twice. Pass the field's control props instead: {(control) => <Password {...control} … />}. In development the element reports it.",
    },
    {
      code: `<Field label="Day" validate>
  <Datepicker aria-label="Day" />
</Field>`,
      reason:
        "A datepicker checks and shows its own errors; validate and error on the field would show a second message. In development the element reports it.",
    },
  ],
};
