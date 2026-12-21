import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Datepicker",
  description:
    "The <artui-datepicker> custom element wraps a labelled native <input type=\"date\">, which handles typing, validation (min, max, required) and form submission before any script runs. The element adds a calendar button and a modal month grid that follows the WAI-ARIA APG Date Picker Dialog pattern, writes validation messages, and in development reports a missing or doubled name. In React and Vue the label source is checked at compile time.",
  status: "stable",
  files: ["datepicker-calendar.ts", "datepicker-dates.ts", "datepicker-element.ts", "datepicker.css"],
  frameworks: {
    react: { files: ["react/datepicker.tsx"], registryDependencies: ["lib/use-element-event.ts"] },
    vue: { files: ["vue/datepicker.vue"] },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom.ts", "lib/light-dismiss.ts", "lib/live-region.ts", "lib/shadow.ts", "lib/visually-hidden.ts", "lib/wcag.ts"],
  props: [
    {
      name: "value",
      type: "Date | null",
      required: true,
      description: "The date, or null; a date the user types stays until value changes.",
      vue: "v-model",
    },
    {
      name: "onChange",
      type: "(next: Date | null) => void",
      required: true,
      description: "Called with the date, or null when empty or incomplete.",
      only: "react",
    },
    {
      name: "@update:model-value",
      type: "(next: Date | null) => void",
      required: false,
      description: "Called with the date, or null; v-model listens for you.",
      only: "vue",
    },
    {
      name: "label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Visible label, rendered as a <label> above the input.",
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
      description: "Id of the element that names the input.",
    },
    {
      name: "locale",
      type: "string",
      required: false,
      defaultValue: "navigator.language",
      description: "Calendar language and first weekday, not the typed format; best left off.",
    },
    {
      name: "weekStart",
      type: "WeekdayName",
      required: false,
      defaultValue: "the locale's first day",
      description: "Lowercase day name the week starts on.",
    },
    {
      name: "min",
      type: "Date",
      required: false,
      description: "Earliest valid date.",
    },
    {
      name: "max",
      type: "Date",
      required: false,
      description: "Latest valid date.",
    },
    {
      name: "isDateDisabled",
      type: "(date: Date) => boolean",
      required: false,
      description: "Disables days in the calendar only; check typed dates yourself.",
    },
    {
      name: "error",
      type: "string",
      required: false,
      description: "Error under the input; the element never replaces it.",
    },
    {
      name: "required",
      type: "boolean",
      required: false,
      description: "Native required; empty shows \"Enter a date.\" after a change or submit.",
    },
    {
      name: "name",
      type: "string",
      required: false,
      description: "Form field name; the date submits as YYYY-MM-DD.",
    },
  ],
  element: {
    tag: "artui-datepicker",
    attributes: [
      {
        name: "locale",
        type: "string",
        required: false,
        defaultValue: "browser language",
        description: "Calendar language and first weekday, not the typed format; best left off.",
      },
      {
        name: "week-start",
        type: "\"sunday\" | \"monday\" | \"tuesday\" | \"wednesday\" | \"thursday\" | \"friday\" | \"saturday\"",
        required: false,
        defaultValue: "the locale's first day",
        description: "Day the week starts on.",
      },
      {
        name: "value",
        type: "YYYY-MM-DD",
        required: false,
        description: "A change is written to the input; put the starting date on the input.",
      },
      {
        name: "disabled-dates",
        type: "string",
        required: false,
        description: "Space-separated YYYY-MM-DD days the calendar disables; set it in artui-month-change.",
      },
    ],
    markup: [
      {
        element: "<input type=\"date\">",
        placement: "inside",
        required: true,
        needsOneOf: ["<label for>", "aria-label", "aria-labelledby"],
        description: "The one date input; keeps min, max, required, disabled and readonly.",
      },
      {
        element: "<label for>",
        placement: "inside",
        required: false,
        description: "Visible label.",
      },
      {
        element: "[data-artui-error-message]",
        placement: "inside",
        required: false,
        description: "Receives validation messages; list its id in the input's aria-describedby.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The label, the input and the error message are page markup, so they work before any script runs. The calendar heading labels the dialog and the day grid.",
    },
    {
      wcag: "2.1.1",
      description:
        "Typing uses the browser's own date input. The day grid has one roving tab stop; the month and close buttons are native <button> elements.",
    },
    {
      wcag: "2.1.2",
      description:
        "The calendar is a modal <dialog>. Escape, the close button, a press outside it and picking a day all close it.",
    },
    {
      wcag: "2.4.3",
      description:
        "Opening the calendar focuses the previous-month button; closing it returns focus to the calendar button.",
    },
    {
      wcag: "2.4.7",
      description:
        "The date input, the calendar button, the month and close buttons and the focused day show an outline from --artui-focus-ring.",
    },
    {
      wcag: "3.3.1",
      description:
        "After a change or a failed submit, the element writes the reason into the message element and sets aria-invalid. Text you wrote there stays.",
    },
    {
      wcag: "3.3.2",
      description:
        "label renders a visible <label for>. React and Vue require exactly one label source at compile time; elsewhere the element reports a missing or doubled name in development.",
    },
    {
      wcag: "4.1.2",
      description:
        "Each day has its full date as its name, with aria-selected, aria-current=\"date\" or aria-disabled. The calendar button is named \"Open date picker\".",
    },
    {
      wcag: "4.1.3",
      description:
        "Polite live regions announce the date and month in the calendar, and a new validation error half a second later.",
    },
  ],
  examples: [
    {
      name: "Controlled with visible label",
      description: "React. Controlled usage with a visible label.",
      code: `const [date, setDate] = useState<Date | null>(null);
<Datepicker label="Appointment date" value={date} onChange={setDate} />`,
    },
    {
      name: "With min/max range",
      description: "Restricts selectable dates to the current year.",
      code: `<Datepicker
  label="Event date"
  value={date}
  onChange={setDate}
  min={new Date(2026, 0, 1)}
  max={new Date(2026, 11, 31)}
/>`,
    },
    {
      name: "With isDateDisabled",
      description: "Disables weekends in the calendar. A typed weekend date still reaches onChange.",
      code: `<Datepicker
  label="Delivery date"
  value={date}
  onChange={setDate}
  isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6}
/>`,
    },
    {
      name: "With external error",
      description: "Error from server-side validation wired to the input.",
      code: `<Datepicker
  label="Birth date"
  value={date}
  onChange={setDate}
  error={serverError}
/>`,
    },
    {
      name: "nl-BE locale",
      description:
        "Dutch month and day names and a Monday week start in the calendar. The typed format of the date input follows the browser, not locale.",
      code: `<Datepicker label="Datum" value={date} onChange={setDate} locale="nl-BE" />`,
    },
    {
      name: "Week starting on Sunday",
      description:
        "Starts the calendar week on Sunday whatever the locale. The month and day names still follow the visitor's browser language. On the element and in Vue: week-start=\"sunday\".",
      code: `<Datepicker label="Check-in date" value={date} onChange={setDate} weekStart="sunday" />`,
    },
    {
      name: "Vue",
      description:
        "Import Datepicker from datepicker.vue, the Vue layer file the CLI writes; datepicker.vue imports the element. v-model takes a Date or null. vue-tsc rejects a Datepicker without label, aria-label or aria-labelledby, or with two of them. No isCustomElement setting is needed.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Datepicker from '@/components/ui/vue/datepicker.vue';

const date = ref<Date | null>(null);
</script>

<template>
  <Datepicker v-model="date" label="Appointment date" name="appointment" />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the label, the date input and an optional error message inside <artui-datepicker> and import datepicker-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Host attributes: locale, week-start (sunday to saturday, in lowercase), value (a change is written to the input) and disabled-dates (space-separated YYYY-MM-DD days the calendar disables). The input keeps min, max, required and name, and submits the date as YYYY-MM-DD. Events: the input's own input and change after a pick, and artui-month-change on the host with detail.start and detail.end (ISO dates) before each month is drawn.",
      code: `<artui-datepicker locale="en-GB">
  <label for="dob">Date of birth</label>
  <input id="dob" type="date" name="dob" min="1900-01-01" max="2026-12-31" required aria-describedby="dob-error">
  <p id="dob-error" data-artui-error-message></p>
</artui-datepicker>`,
    },
  ],
  related: ["Image"],
  donts: [
    {
      code: `<Datepicker value={date} onChange={setDate} />`,
      reason:
        "Missing label source. Compile error in React and Vue: every Datepicker needs label, aria-label or aria-labelledby so screen reader users know what the field is for. Where you write the input yourself (HTML, Svelte, Angular), the element reports an unnamed date input in development.",
    },
    {
      code: `<Datepicker label="Date" aria-label="Date" value={date} onChange={setDate} />`,
      reason:
        "Two label sources at once. Compile error in React and Vue: pass exactly one of label, aria-label or aria-labelledby. Where you write the input yourself (HTML, Svelte, Angular), the element reports two name sources in development, unless aria-labelledby points at the <label>.",
    },
    {
      code: `<Datepicker label="Date" value={date} onChange={setDate} locale="nl_BE" />`,
      reason:
        "Not a BCP-47 tag (the separator is a hyphen: nl-BE). The calendar falls back to the browser language and the element reports the tag in development.",
    },
    {
      code: `<artui-datepicker>
  <label for="dob">Date of birth</label>
  <input id="dob" type="date">
  <p data-artui-error-message></p>
</artui-datepicker>`,
      reason:
        "An error message the input does not reference. Screen readers never connect it to the field. Give it an id and list that id in the input's aria-describedby; the element reports the gap in development (WCAG 3.3.1).",
    },
  ],
};
