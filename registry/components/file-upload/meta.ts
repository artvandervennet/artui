import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "FileUpload",
  description:
    "The <artui-file-upload> custom element adds checks, a file list and an optional drop area to one <input type=\"file\">, which stays the control: it takes focus, opens the picker with Enter or Space and submits with its form. It selects files; it does not upload them. Every choice, from the picker, a drop or a remove, is checked against accept, max-size (bytes per file), max-files and multiple, which browsers do not check for dropped files. A file that fails is taken off the input, so no form sends it, and is listed with its reason; while one is listed the input has that reason as its custom validity, so a submit stops. The list shows each file's name and size with a remove button named \"Remove <name>\"; after a remove focus goes to the next remove button, or to the input. Each change is announced once through a polite live region. With drop-area the whole field takes dropped files, with a visible state while files are over it, and a drop that just misses it does not open the file. It sits inside <artui-field>, which holds the label, hint and error message and shows the first reason as the error. Without script it is a labelled file input that submits. In React and Vue a FileUpload outside a Field, a label, hint or error of its own, an accept token that is not an extension or MIME type, and maxFiles without multiple are compile errors; in development the element reports these and the rest of the wrong markup.",
  status: "beta",
  files: ["file-upload-element.ts", "file-upload-types.ts", "file-upload.css"],
  frameworks: {
    react: { files: ["react/file-upload.tsx"], registryDependencies: ["lib/use-element-event.ts"] },
    vue: { files: ["vue/file-upload.vue"] },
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
      name: "aria-labelledby",
      type: "string",
      required: true,
      description: "The Field label's id. Spread the Field's control on FileUpload, which also passes id, aria-describedby and aria-invalid.",
    },
    {
      name: "onFilesChange",
      type: "(files: File[]) => void",
      required: false,
      description: "Runs with the files the input holds after each choice, drop or remove.",
      only: "react",
    },
    {
      name: "modelValue",
      type: "File[]",
      required: false,
      description: "The files the input holds; set [] to clear the field.",
      vue: "v-model",
      only: "vue",
    },
    {
      name: "accept",
      type: "string",
      required: false,
      description: "Extensions with their dot (\".pdf\") or MIME types (\"image/*\"), comma-separated. Any other token is a compile error.",
    },
    {
      name: "multiple",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Lets the person choose more than one file.",
    },
    {
      name: "maxFiles",
      type: "number",
      required: false,
      when: "multiple only",
      description: "The most files the input keeps; the rest are listed as refused.",
    },
    {
      name: "maxSize",
      type: "number",
      required: false,
      description: "The largest file, in bytes. 1 MB is 1,000,000 bytes.",
    },
    {
      name: "dropArea",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Lets the whole field take files dropped on it, as well as the picker.",
    },
    {
      name: "locale",
      type: "string",
      required: false,
      defaultValue: "the page language",
      description: "BCP-47 tag the sizes and the list of types are written in.",
    },
    {
      name: "messages",
      type: "Partial<Record<FileUploadMessage, string>>",
      required: false,
      description: "Its texts, translated; {name}, {size}, {max}, {types} and {count} are filled in.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-file-upload>.",
      vue: "class",
    },
    {
      name: "...input attributes",
      type: "InputHTMLAttributes",
      required: false,
      description: "Go to the <input>: name, required, disabled, form, capture, ref. Not type, value or onChange.",
      vue: "other attributes",
    },
  ],
  parts: [
    {
      key: "FileUpload",
      react: "FileUpload",
      vue: "FileUpload",
      in: ["Field"],
      description: "The file input and the file list. The Field around it holds the label, hint and error message.",
    },
  ],
  element: {
    tag: "artui-file-upload",
    attributes: [
      {
        name: "drop-area",
        type: "boolean",
        required: false,
        description: "Lets the whole field take files dropped on it.",
      },
      {
        name: "max-size",
        type: "number",
        required: false,
        description: "The largest file, in bytes.",
      },
      {
        name: "max-files",
        type: "number",
        required: false,
        description: "The most files the input keeps. Needs multiple on the input.",
      },
      {
        name: "locale",
        type: "string",
        required: false,
        defaultValue: "the page language",
        description: "BCP-47 tag the sizes and the list of types are written in.",
      },
      {
        name: "value-missing-message",
        type: "string",
        required: false,
        defaultValue: "\"Select a file.\"",
        description: "Shown when a required input is empty, after a submit or a remove. The field's own value-missing-message wins.",
      },
      {
        name: "type-mismatch-message",
        type: "string",
        required: false,
        defaultValue: "\"{name} must be of type {types}.\"",
        description: "Shown for a file accept does not list.",
      },
      {
        name: "too-large-message",
        type: "string",
        required: false,
        defaultValue: "\"{name} must be smaller than {max}.\"",
        description: "Shown for a file above max-size. {size} is the file's size.",
      },
      {
        name: "too-many-message",
        type: "string",
        required: false,
        defaultValue: "\"Choose up to {max} files.\"",
        description: "Shown for the files past max-files.",
      },
      {
        name: "not-multiple-message",
        type: "string",
        required: false,
        defaultValue: "\"Choose one file.\"",
        description: "Shown for the files past the first, dropped on an input without multiple.",
      },
      {
        name: "chosen-message",
        type: "string",
        required: false,
        defaultValue: "\"{count} files chosen\"",
        description: "Announced after a choice of several files.",
      },
      {
        name: "chosen-one-message",
        type: "string",
        required: false,
        defaultValue: "\"{name} chosen\"",
        description: "Announced after a choice of one file.",
      },
      {
        name: "removed-message",
        type: "string",
        required: false,
        defaultValue: "\"{name} removed\"",
        description: "Announced after a remove.",
      },
      {
        name: "remove-label",
        type: "string",
        required: false,
        defaultValue: "\"Remove {name}\"",
        description: "Name of each remove button; without {name}, its visible text.",
      },
    ],
    markup: [
      {
        element: "<artui-field>",
        placement: "around <artui-file-upload>",
        required: true,
        needs: ["<label for>"],
        description: "Holds the label, a hint that says the types and limits, and the error message.",
      },
      {
        element: "<input type=\"file\">",
        placement: "direct child",
        required: true,
        needs: ["id"],
        description: "The control. name, accept, multiple and required stay on it.",
      },
      {
        element: "<ul data-artui-file-list>",
        placement: "direct child, after the input",
        required: false,
        description: "Where the element lists the files; it adds one when it is missing.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The field ties the label, hint and error message to the input with for and aria-describedby; the chosen files are a list.",
    },
    {
      wcag: "2.1.1",
      description:
        "The native file input is the control: Tab reaches it, Enter or Space opens the picker. Dropping files is an extra for pointer users, never the only way.",
    },
    {
      wcag: "2.4.3",
      description: "After a remove, focus goes to the next remove button, or to the input when the list is empty.",
    },
    {
      wcag: "2.5.8",
      description: "The choose button and each remove button are at least 44 by 44 pixels.",
    },
    {
      wcag: "3.3.1",
      description:
        "A file that fails is listed with its reason, and the field shows the first reason above the input with a mark read as \"Error:\"; a failed submit focuses the input, or the error summary when the form has one.",
    },
    {
      wcag: "4.1.2",
      description:
        "The input is named by the field's label; each remove button is named after its file: \"Remove report.pdf\".",
    },
    {
      wcag: "4.1.3",
      description:
        "Each choice and each remove is announced once through a polite live region, with what was refused: \"2 files chosen\", \"report.pdf removed\".",
    },
  ],
  examples: [
    {
      name: "Documents",
      description: "Several PDFs, each up to 5 MB.",
      code: `<Field label="Documents" hint="PDF, up to 5 MB each.">
  {(control) => <FileUpload {...control} name="docs" accept=".pdf" maxSize={5_000_000} multiple />}
</Field>`,
    },
    {
      name: "Drop area",
      description: "The whole field takes dropped files, as well as the picker.",
      code: `<Field label="Photos" hint="JPEG or PNG, up to 3 files.">
  {(control) => <FileUpload {...control} name="photos" accept="image/jpeg,image/png" multiple maxFiles={3} dropArea />}
</Field>`,
    },
    {
      name: "Vue",
      description:
        "Import FileUpload from file-upload.vue, the Vue layer file the CLI writes; it imports the element. Put it in a Field, bind the slot's control on it and the files with v-model.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';
import FileUpload from '@/components/ui/vue/file-upload.vue';

const files = ref<File[]>([]);
</script>

<template>
  <Field v-slot="{ control }" label="Documents" hint="PDF.">
    <FileUpload v-bind="control" v-model="files" accept=".pdf" multiple />
  </Field>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the parts yourself and import field-element.ts and file-upload-element.ts once in your bundle. The same markup works in Svelte and Angular templates.",
      code: `<artui-field>
  <label for="docs">Documents</label>
  <p data-artui-hint>PDF, up to 5 MB each.</p>
  <p data-artui-error-message></p>
  <artui-file-upload max-size="5000000">
    <input id="docs" type="file" name="docs" accept=".pdf" multiple>
    <ul data-artui-file-list></ul>
  </artui-file-upload>
</artui-field>`,
    },
  ],
  related: ["Field", "Progress"],
  donts: [
    {
      code: `<artui-file-upload>
  <label for="docs">Documents</label>
  <input id="docs" type="file" name="docs">
</artui-file-upload>`,
      reason:
        "A label inside the file upload. The label, hint and error message go in the <artui-field> around it. A label prop is a compile error in React and Vue; in development the element reports it.",
    },
    {
      code: `<FileUpload {...control} maxFiles={3} />`,
      reason: "maxFiles without multiple: the input takes one file. A compile error in React and Vue; in development the element reports it.",
    },
    {
      code: `<artui-file-upload drop-area>
  <input type="file" style="display: none">
  <p>Drop files here</p>
</artui-file-upload>`,
      reason:
        "A hidden input and a drop area as the only way in. Keyboard, screen reader and speech users need the input; dropping is an extra.",
    },
  ],
};
