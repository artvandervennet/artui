import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "FileUpload",
  description:
    "The <artui-file-upload> custom element adds checks, a file list and an optional drop area to one <input type=\"file\">, which stays the control: it takes focus, opens the picker with Enter or Space and submits with its form. It selects files; it does not upload them. Every choice, from the picker, a drop or a remove, is checked against accept, max-size (bytes per file), max-files and multiple, which browsers do not check for dropped files. A file that fails is taken off the input, so no form sends it, and is listed with its reason; while one is listed the input is invalid, so a submit stops and focuses it. The list shows each file's name and size with a remove button named \"Remove <name>\"; after a remove focus goes to the next remove button, or to the input. Each change is announced once through a polite live region. With drop-area the whole field takes dropped files, with a visible state while files are over it, and a drop that just misses it does not open the file. The label, hint and error work as in the other form fields. Without script it is a labelled file input that submits. In React and Vue a missing name, an accept token that is not an extension or MIME type, and maxFiles without multiple are compile errors; in development the element reports these and the rest of the wrong markup.",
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
      description: "Id of the element that names the field, such as a heading.",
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
      name: "hint",
      type: "ReactNode",
      required: false,
      description: "Help text above the input, read as its description. Say the types and limits here.",
      vueType: "string",
    },
    {
      name: "error",
      type: "string",
      required: false,
      description: "An error from the app, such as a failed upload; wins over the field's own messages.",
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
      description: "The field's texts, translated; {name}, {size}, {max}, {types} and {count} are filled in.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-file-upload>.",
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
      description: "Go to the <input>: name, required, disabled, form, capture, ref. Not type, value or onChange.",
      vue: "other attributes",
    },
  ],
  parts: [
    {
      key: "FileUpload",
      react: "FileUpload",
      vue: "FileUpload",
      description: "The field: label, hint, error message, file input and file list.",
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
        name: "error",
        type: "string",
        required: false,
        description: "An error from the app; wins over the field's own messages.",
      },
      {
        name: "value-missing-message",
        type: "string",
        required: false,
        defaultValue: "\"Select a file.\"",
        description: "Shown when a required field is empty after a submit or a remove.",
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
        element: "<input type=\"file\">",
        placement: "direct child",
        required: true,
        needsOneOf: ["<label for>", "aria-label", "aria-labelledby"],
        description: "The control. name, accept, multiple and required stay on it.",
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
        description: "Help text, read as the description. Say the types and limits here.",
      },
      {
        element: "[data-artui-error-message]",
        placement: "direct child, before the input",
        required: false,
        description: "Where the error shows; the element adds an empty one when it is missing.",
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
        "The label, hint and error message are tied to the input with for and aria-describedby; the chosen files are a list.",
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
        "A file that fails is listed with its reason, and the first reason shows above the input with a mark read as \"Error:\"; a failed submit focuses the input.",
    },
    {
      wcag: "4.1.2",
      description:
        "React and Vue require exactly one of label, aria-label or aria-labelledby; each remove button is named after its file: \"Remove report.pdf\".",
    },
    {
      wcag: "4.1.3",
      description: "Each choice and each remove is announced once through a polite live region: \"2 files chosen\", \"report.pdf removed\".",
    },
  ],
  examples: [
    {
      name: "Documents",
      description: "Several PDFs, each up to 5 MB.",
      code: `<FileUpload label="Documents" hint="PDF, up to 5 MB each." name="docs" accept=".pdf" maxSize={5_000_000} multiple />`,
    },
    {
      name: "Drop area",
      description: "The whole field takes dropped files, as well as the picker.",
      code: `<FileUpload label="Photos" hint="JPEG or PNG, up to 3 files." name="photos" accept="image/jpeg,image/png" multiple maxFiles={3} dropArea />`,
    },
    {
      name: "Vue",
      description:
        "Import FileUpload from file-upload.vue, the Vue layer file the CLI writes; it imports the element. Bind the files with v-model.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import FileUpload from '@/components/ui/vue/file-upload.vue';

const files = ref<File[]>([]);
</script>

<template>
  <FileUpload v-model="files" label="Documents" accept=".pdf" multiple />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the parts yourself and import file-upload-element.ts once in your bundle. The same markup works in Svelte and Angular templates.",
      code: `<artui-file-upload max-size="5000000">
  <label for="docs">Documents</label>
  <p id="docs-hint" data-artui-hint>PDF, up to 5 MB each.</p>
  <p data-artui-error-message></p>
  <input id="docs" type="file" name="docs" accept=".pdf" multiple aria-describedby="docs-hint">
  <ul data-artui-file-list></ul>
</artui-file-upload>`,
    },
  ],
  related: ["Progress", "Field"],
  donts: [
    {
      code: `<FileUpload label="Documents" maxFiles={3} />`,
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
