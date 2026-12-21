import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Switch",
  description:
    "The <artui-switch> custom element wraps one <input type=\"checkbox\" role=\"switch\">, which keeps its label, name, value, checked, required, disabled and form, and works without script. Its CSS draws the track and thumb from :checked, :disabled and :focus-visible, can write the state as \"On\"/\"Off\" text that screen readers skip, and keeps the state visible in forced colours and the thumb moving the right way in right-to-left text. While the input is aria-busy the element ignores presses, so a change being saved cannot be undone halfway. In React and Vue a missing name is a compile error; in development the element reports wrong markup in every framework and warns about a switch in a form with a submit button.",
  status: "stable",
  files: ["switch-element.ts", "switch.css"],
  frameworks: {
    react: { files: ["react/switch.tsx"] },
    vue: { files: ["vue/switch.vue"] },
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
      description: "Visible label, rendered as a <label> before the track.",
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
      description: "Id of the element that names the switch, such as your own <label for>.",
    },
    {
      name: "checked",
      type: "boolean",
      required: false,
      description: "Whether the switch is on, controlled; pass onCheckedChange with it.",
      vue: "v-model",
    },
    {
      name: "onCheckedChange",
      type: "(checked: boolean) => void",
      required: false,
      description: "Runs with the new state when the person switches it, also for a press before hydration.",
      vue: "@update:model-value",
    },
    {
      name: "defaultChecked",
      type: "boolean",
      required: false,
      description: "Whether the switch starts on, uncontrolled; not with checked.",
      only: "react",
    },
    {
      name: "pending",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Marks a save in progress: the switch ignores presses but stays focusable.",
    },
    {
      name: "stateText",
      type: "boolean | { on: AccessibleText; off: AccessibleText }",
      required: false,
      defaultValue: "false",
      description: "Shows the state in words after the track: \"On\" and \"Off\", or your own.",
    },
    {
      name: "disabled",
      type: "boolean",
      required: false,
      description: "Disables the input.",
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
      description: "Go to the <input>: name, value, required, onChange, className, ref. Not type or role.",
      vue: "other attributes",
    },
  ],
  element: {
    tag: "artui-switch",
    attributes: [
      {
        name: "state-text",
        type: "boolean",
        required: false,
        description: "Shows the state in words after the track; screen readers skip them.",
      },
      {
        name: "text-on",
        type: "string",
        required: false,
        defaultValue: "\"On\"",
        description: "The word for on, with state-text.",
      },
      {
        name: "text-off",
        type: "string",
        required: false,
        defaultValue: "\"Off\"",
        description: "The word for off, with state-text.",
      },
    ],
    markup: [
      {
        element: "<input type=\"checkbox\" role=\"switch\">",
        placement: "direct child",
        required: true,
        needsOneOf: ["<label for>", "aria-label", "aria-labelledby"],
        description: "The one switch; name what it turns on, not its state. aria-busy=\"true\" marks a save.",
      },
      {
        element: "<label for>",
        placement: "before <artui-switch>",
        required: false,
        description: "Visible label.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.4.1",
      description:
        "The thumb's side shows the state besides the colour, and stateText writes it in words after the track for people who cannot rely on either.",
    },
    {
      wcag: "1.4.11",
      description:
        "In the default tokens the track's edge and the off thumb have 5.3:1 contrast with the page, and the on track 3.9:1 with the page and its thumb (light; 5.2:1 and 9.4:1 dark). In forced colours the track, thumb and checked fill take system colours, so the state stays visible.",
    },
    {
      wcag: "2.1.1",
      description: "It is a native checkbox: Tab reaches it and Space switches it, also before any script runs.",
    },
    {
      wcag: "2.4.7",
      description: "The input shows the focus ring on keyboard focus, also in forced colours.",
    },
    {
      wcag: "2.5.8",
      description:
        "A press counts in an area of at least 24 by 24 pixels around the track, and 44 by 44 on touch screens, without changing the track's size.",
    },
    {
      wcag: "4.1.2",
      description:
        "role=\"switch\" makes screen readers say on or off. React and Vue require exactly one of label, aria-label or aria-labelledby; the element reports a missing or wrong role, a type other than checkbox, aria-checked, a missing name, a name that is only a state, such as \"On\", and a name that changes when the switch does.",
    },
    {
      wcag: "4.1.2",
      description:
        "While pending the input carries aria-busy=\"true\" and stays focusable; a press does nothing until the save is done.",
    },
  ],
  examples: [
    {
      name: "Controlled",
      description: "The app holds the state and acts on each change at once.",
      code: `const [isOn, setIsOn] = useState(false);
<Switch label="Email notifications" checked={isOn} onCheckedChange={setIsOn} />`,
    },
    {
      name: "Saved on the server",
      description:
        "Switch at once, mark the switch pending while the change is saved, and switch it back with a message if the save fails. The element ignores presses while pending; the message is the app's to announce.",
      code: `const [isOn, setIsOn] = useState(false);
const [isSaving, setIsSaving] = useState(false);
const [error, setError] = useState('');

async function handleCheckedChange(next: boolean) {
  setIsOn(next);
  setIsSaving(true);
  setError('');
  try {
    await saveSetting('notifications', next);
  } catch {
    setIsOn(!next);
    setError('Could not save. Notifications are still ' + (next ? 'off' : 'on') + '.');
  } finally {
    setIsSaving(false);
  }
}

<Switch label="Notifications" checked={isOn} onCheckedChange={handleCheckedChange} pending={isSaving} />
<p role="status">{error}</p>`,
    },
    {
      name: "With the state in words",
      description: "stateText writes the state after the track; pass your own words to translate them.",
      code: `<Switch label="Meldingen" defaultChecked stateText={{ on: 'Aan', off: 'Uit' }} />`,
    },
    {
      name: "Vue",
      description:
        "Import Switch from switch.vue, the Vue layer file the CLI writes; it imports the element. Bind the state with v-model. vue-tsc rejects a Switch without a name or with two.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Switch from '@/components/ui/vue/switch.vue';

const isOn = ref(false);
</script>

<template>
  <Switch v-model="isOn" label="Email notifications" />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the label and input yourself and import switch-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Host attributes: state-text (shows the state in words), text-on and text-off (the words). Set aria-busy=\"true\" on the input while a change is saved.",
      code: `<label for="notifications">Email notifications</label>
<artui-switch state-text>
  <input id="notifications" name="notifications" type="checkbox" role="switch">
</artui-switch>`,
    },
  ],
  related: ["Password", "Select"],
  donts: [
    {
      code: `<Switch />`,
      reason:
        "No name. A compile error in React and Vue: pass label, aria-label or aria-labelledby. In plain HTML the element reports a switch without a name in development (WCAG 4.1.2).",
    },
    {
      code: `<Switch aria-label={isOn ? 'On' : 'Off'} checked={isOn} onCheckedChange={setIsOn} />`,
      reason:
        "A name that is the state. Screen readers already say on or off, so they hear \"On, on\" and never what it switches. Name what it controls. In development the element reports it.",
    },
    {
      code: `<form onSubmit={save}>
  <Switch label="Newsletter" name="newsletter" />
  <button type="submit">Save</button>
</form>`,
      reason:
        "A switch acts at once; a setting that only applies on Save is a checkbox. In development the element warns.",
    },
    {
      code: `<artui-switch>
  <input type="checkbox" aria-label="Dark mode">
</artui-switch>`,
      reason:
        "No role=\"switch\": screen readers call it a checkbox and say checked instead of on. The switch attribute alone is not enough, because only Safari knows it. In development the element reports it.",
    },
  ],
};
