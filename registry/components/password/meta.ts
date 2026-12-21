import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Password",
  description:
    "The <artui-password> custom element wraps one <input type=\"password\">, which keeps its label, name, autocomplete and form and works without script, and adds a show/hide toggle button after it. The button switches the input to text and back, says its state through aria-pressed, keeps the caret in the field on a mouse press and announces the change there. The input goes back to a password field when its form is submitted, when it is disabled and when the element leaves the page. In React and Vue a missing name or a missing password autocomplete value is a compile error; in development the element reports a missing input, name or button name in every framework and warns about a missing autocomplete.",
  status: "stable",
  files: ["password-element.ts", "password.css"],
  frameworks: {
    react: { files: ["react/password.tsx"], registryDependencies: ["lib/use-element-event.ts"] },
    vue: { files: ["vue/password.vue"] },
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
      name: "autoComplete",
      type: "\"current-password\" | \"current-password webauthn\" | \"new-password\" | \"one-time-code\"",
      required: true,
      description: "What the field holds, so password managers can fill it.",
      vue: "autocomplete",
    },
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
      description: "Id of the element that names the field, such as your own <label for>.",
    },
    {
      name: "value",
      type: "string",
      required: false,
      description: "The password; leave it out and read the form instead.",
      vue: "v-model",
      only: "vue",
    },
    {
      name: "toggleLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Show password\"",
      description: "Name of the toggle button; aria-pressed says the state.",
    },
    {
      name: "shownMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Password shown\"",
      description: "Announced when the password shows while focus is in the field.",
    },
    {
      name: "hiddenMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Password hidden\"",
      description: "Announced when the password hides while focus is in the field.",
    },
    {
      name: "disabled",
      type: "boolean",
      required: false,
      description: "Disables the input and the toggle button.",
    },
    {
      name: "id",
      type: "string",
      required: false,
      description: "Id of the input; keep it stable, password managers remember it.",
    },
    {
      name: "...input attributes",
      type: "InputHTMLAttributes",
      required: false,
      description: "Go to the <input>: name, value, onChange, required, className, ref. Not type.",
      vue: "other attributes",
      vueType: "InputHTMLAttributes",
    },
  ],
  element: {
    tag: "artui-password",
    attributes: [
      {
        name: "toggle-label",
        type: "string",
        required: false,
        defaultValue: "\"Show password\"",
        description: "Name of the toggle button the element adds.",
      },
      {
        name: "shown-message",
        type: "string",
        required: false,
        defaultValue: "\"Password shown\"",
        description: "Announced when the password shows while focus is in the field.",
      },
      {
        name: "hidden-message",
        type: "string",
        required: false,
        defaultValue: "\"Password hidden\"",
        description: "Announced when the password hides while focus is in the field.",
      },
    ],
    markup: [
      {
        element: "<input type=\"password\">",
        placement: "direct child",
        required: true,
        needs: ["autocomplete"],
        needsOneOf: ["<label for>", "aria-label", "aria-labelledby"],
        description: "The one field; the element switches its type while the password shows.",
      },
      {
        element: "<label for>",
        placement: "before <artui-password>",
        required: false,
        description: "Visible label; outside the host, so it does not wrap the button.",
      },
      {
        element: "<button>",
        placement: "direct child",
        required: false,
        needs: ["text"],
        description: "The toggle; added after the input when missing.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.5",
      description:
        "React and Vue require a password autocomplete value; the element leaves autocomplete untouched and warns in development when it is missing or another value.",
    },
    {
      wcag: "2.1.1",
      description:
        "The toggle is a real <button type=\"button\"> after the input, so Tab reaches the field first and then the button, and Enter or Space presses it.",
    },
    {
      wcag: "2.4.7",
      description: "The button shows the focus ring on keyboard focus, which stays visible in forced colours.",
    },
    {
      wcag: "2.5.8",
      description: "The button is at least 44 by 44 pixels.",
    },
    {
      wcag: "4.1.2",
      description:
        "The button keeps one name and says whether the password shows through aria-pressed. It is disabled with the input, also inside a disabled <fieldset>. React and Vue require exactly one of label, aria-label or aria-labelledby; the element reports an input or button without a name, and a <label> wrapped around the element, which would name the input after the button too.",
    },
    {
      wcag: "4.1.3",
      description:
        "A mouse press leaves focus in the field, so the focused button can't speak its state; the element announces \"Password shown\" or \"Password hidden\" through a polite live region then.",
    },
  ],
  examples: [
    {
      name: "Sign-in field",
      description: "A labelled password field with the toggle. The label is rendered as a <label> before the field.",
      code: `<Password label="Password" autoComplete="current-password" name="password" required />`,
    },
    {
      name: "Controlled new password",
      description:
        "Every input prop goes to the <input>, so the value can be controlled and described as usual.",
      code: `const [password, setPassword] = useState('');
<Password
  label="New password"
  autoComplete="new-password"
  name="new-password"
  minLength={12}
  aria-describedby="password-hint"
  value={password}
  onChange={(event) => setPassword(event.currentTarget.value)}
/>
<p id="password-hint">At least 12 characters.</p>`,
    },
    {
      name: "Label outside the component",
      description:
        "When a form layout renders the <label>, give it an id and point aria-labelledby at it; keep its for on the input id.",
      code: `<label id="password-label" htmlFor="password">Password</label>
<Password id="password" aria-labelledby="password-label" autoComplete="current-password" />`,
    },
    {
      name: "Translated",
      description: "Every string the user meets can be set.",
      code: `<Password
  label="Wachtwoord"
  autoComplete="current-password"
  toggleLabel="Wachtwoord tonen"
  shownMessage="Wachtwoord zichtbaar"
  hiddenMessage="Wachtwoord verborgen"
/>`,
    },
    {
      name: "Vue",
      description:
        "Import Password from password.vue, the Vue layer file the CLI writes; it imports the element. Bind the value with v-model. vue-tsc rejects a Password without a name, with two names, or without a password autocomplete value.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Password from '@/components/ui/vue/password.vue';

const password = ref('');
</script>

<template>
  <Password v-model="password" label="Password" autocomplete="current-password" name="password" required />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the label and input yourself and import password-element.ts once in your bundle. The same markup works in Svelte and Angular templates. The element adds the toggle button after the input. Host attributes: toggle-label, shown-message and hidden-message. The host fires artui-shown-change with detail.shown.",
      code: `<label for="password">Password</label>
<artui-password toggle-label="Show password">
  <input id="password" name="password" type="password" autocomplete="current-password" required>
</artui-password>`,
    },
  ],
  related: ["Datepicker", "Select"],
  donts: [
    {
      code: `<Password autoComplete="current-password" />`,
      reason:
        "No name. A compile error in React and Vue: pass label, aria-label or aria-labelledby. In plain HTML the element reports an input without a name in development (WCAG 4.1.2).",
    },
    {
      code: `<input type="password" autoComplete="off" />`,
      reason:
        "Turning autocomplete off stops password managers from filling and saving the field. A compile error in React and Vue; in plain HTML the element warns in development (WCAG 1.3.5).",
    },
    {
      code: `<label>
  Password
  <artui-password><input type="password" autocomplete="current-password"></artui-password>
</label>`,
      reason:
        "A <label> around the element also wraps the toggle button, so the input is named \"Password Show password\". Put the <label> before the element and point its for at the input's id. In development the element reports it.",
    },
    {
      code: `<artui-password><input type="text" aria-label="Password"></artui-password>`,
      reason:
        "A text input shows the password from the start, and the browser does not treat it as a password field. Write type=\"password\"; the element switches it only while the user asks. In development the element reports it.",
    },
  ],
};
