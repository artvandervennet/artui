import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Scheme",
  description:
    "The <artui-scheme> custom element switches the page between the visitor's system colour scheme, light and dark. Write a <button> that cycles auto → light → dark, or a <fieldset> with a <legend> and three native radios. The element writes the scheme to an attribute on <html> (data-scheme), keeps <meta name=\"color-scheme\"> in step, keeps every switch on the page and in other tabs in step, and with remember saves the choice in localStorage. scheme-script.ts exports the inline <head> script that applies a remembered scheme before the first paint. In React and Vue a missing or empty legend, an empty scheme name and a button name without {scheme} are compile errors; in development the element reports wrong markup in every framework.",
  status: "beta",
  files: ["scheme-element.ts", "scheme-script.ts", "scheme.css"],
  frameworks: {
    react: { files: ["react/scheme.tsx"], registryDependencies: ["lib/use-element-event.ts"] },
    vue: { files: ["vue/scheme-choice.vue", "vue/scheme.vue"] },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom.ts", "lib/wcag.ts"],
  props: [
    {
      name: "remember",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Saves the choice in localStorage and follows other tabs.",
    },
    {
      name: "storageKey",
      type: "string",
      required: false,
      defaultValue: "\"artui-scheme\"",
      description: "localStorage key; pass the same to getSchemeScript.",
    },
    {
      name: "attribute",
      type: "string",
      required: false,
      defaultValue: "\"data-scheme\"",
      description: "Attribute on <html> that holds the scheme; pass the same to getSchemeScript.",
    },
    {
      name: "buttonLabel",
      type: "`${string}{scheme}${string}`",
      required: false,
      defaultValue: "\"Colour scheme: {scheme}. Switch to {next}.\"",
      description: "The button's name, with {scheme} for the current scheme and {next} for the next.",
    },
    {
      name: "autoLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"System\"",
      description: "Name of the system scheme, shown and spoken.",
    },
    {
      name: "lightLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Light\"",
      description: "Name of the light scheme.",
    },
    {
      name: "darkLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Dark\"",
      description: "Name of the dark scheme.",
    },
    {
      name: "onSchemeChange",
      type: "(scheme: \"auto\" | \"light\" | \"dark\") => void",
      required: false,
      description: "Runs when the page's scheme changes, from any switch or tab.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-scheme>.",
    },
    {
      name: "Scheme.Choice.legend",
      type: "AccessibleText",
      required: true,
      description: "Visible name of the radio group.",
    },
    {
      name: "Scheme.Choice.remember",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Saves the choice in localStorage and follows other tabs.",
    },
    {
      name: "Scheme.Choice.storageKey",
      type: "string",
      required: false,
      defaultValue: "\"artui-scheme\"",
      description: "localStorage key; pass the same to getSchemeScript.",
    },
    {
      name: "Scheme.Choice.attribute",
      type: "string",
      required: false,
      defaultValue: "\"data-scheme\"",
      description: "Attribute on <html> that holds the scheme.",
    },
    {
      name: "Scheme.Choice.autoLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"System\"",
      description: "Label of the system radio.",
    },
    {
      name: "Scheme.Choice.lightLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Light\"",
      description: "Label of the light radio.",
    },
    {
      name: "Scheme.Choice.darkLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Dark\"",
      description: "Label of the dark radio.",
    },
    {
      name: "Scheme.Choice.onSchemeChange",
      type: "(scheme: \"auto\" | \"light\" | \"dark\") => void",
      required: false,
      description: "Runs when the page's scheme changes, from any switch or tab.",
    },
    {
      name: "Scheme.Choice.className",
      type: "string",
      required: false,
      description: "Class on <artui-scheme>.",
    },
  ],
  parts: [
    {
      key: "Scheme",
      react: "Scheme",
      vue: "Scheme",
      description: "A button that cycles system, light and dark.",
    },
    {
      key: "Scheme.Choice",
      react: "Scheme.Choice",
      vue: "SchemeChoice",
      description: "Three radios instead of a button. Use it on its own, not inside Scheme.",
    },
  ],
  element: {
    tag: "artui-scheme",
    attributes: [
      {
        name: "remember",
        type: "boolean",
        required: false,
        description: "Saves the choice in localStorage and follows other tabs.",
      },
      {
        name: "storage-key",
        type: "string",
        required: false,
        defaultValue: "\"artui-scheme\"",
        description: "localStorage key.",
      },
      {
        name: "attribute",
        type: "string",
        required: false,
        defaultValue: "\"data-scheme\"",
        description: "Attribute on <html> that holds the scheme.",
      },
      {
        name: "button-label",
        type: "string",
        required: false,
        defaultValue: "\"Colour scheme: {scheme}. Switch to {next}.\"",
        description: "The button's name; {scheme} is required.",
      },
      {
        name: "auto-label",
        type: "string",
        required: false,
        defaultValue: "\"System\"",
        description: "Name of the system scheme in the button's name.",
      },
      {
        name: "light-label",
        type: "string",
        required: false,
        defaultValue: "\"Light\"",
        description: "Name of the light scheme in the button's name.",
      },
      {
        name: "dark-label",
        type: "string",
        required: false,
        defaultValue: "\"Dark\"",
        description: "Name of the dark scheme in the button's name.",
      },
    ],
    markup: [
      {
        element: "<button type=\"button\"> or <fieldset>",
        placement: "in <artui-scheme>",
        required: true,
        description: "One of the two: a button cycles the scheme, a fieldset of radios picks it.",
      },
      {
        element: "[data-artui-when]",
        placement: "in the <button>",
        required: false,
        when: "with <button>",
        description: "\"auto\", \"light\" or \"dark\": shown only while that scheme is on.",
      },
      {
        element: "<legend>",
        placement: "first in the <fieldset>",
        required: true,
        when: "with <fieldset>",
        needs: ["text"],
        description: "Name of the radio group.",
      },
      {
        element: "<input type=\"radio\">",
        placement: "in the <fieldset>, three",
        required: true,
        when: "with <fieldset>",
        needs: ["name", "value", "label"],
        description: "One each for auto, light and dark, with the same name.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The choice is a <fieldset> whose <legend> names the three radios as a group. The element reports a fieldset without a legend.",
    },
    {
      wcag: "2.1.1",
      description:
        "Both shapes are native controls: the button takes Enter and Space, the radios take Tab and the arrow keys. The element reports radios that do not share one name, which breaks the arrow keys.",
    },
    {
      wcag: "2.5.3",
      description:
        "The button's name contains the scheme name it shows. The element reports visible button text the name does not contain.",
    },
    {
      wcag: "4.1.2",
      description:
        "The button's name states the current scheme and what a press does (\"Colour scheme: Dark. Switch to System.\"); the checked radio is the current scheme. Both follow changes made by other switches and other tabs.",
    },
    {
      wcag: "2.5.8",
      description: "The button and each radio label are at least 44 by 44 pixels.",
    },
  ],
  examples: [
    {
      name: "Cycle button",
      description:
        "One button in the site header. Each press moves auto → light → dark → auto; the circle and the word show the current scheme.",
      code: `<Scheme remember />`,
    },
    {
      name: "Choice",
      description: "Three radios on a settings page, where there is room to show every option.",
      code: `<Scheme.Choice legend="Colour scheme" remember />`,
    },
    {
      name: "Head script",
      description:
        "Apply the remembered scheme before the first paint. In the Next.js App Router, add suppressHydrationWarning to <html>, because the script changes its attribute before React hydrates.",
      code: `import { SCHEME_SCRIPT } from '@/components/ui/scheme-script';

<html lang="en" data-scheme="auto" suppressHydrationWarning>
  <head>
    <meta name="color-scheme" content="light dark" />
    <script dangerouslySetInnerHTML={{ __html: SCHEME_SCRIPT }} />
  </head>
  <body>…</body>
</html>`,
    },
    {
      name: "Vue",
      description:
        "Import Scheme from scheme.vue and SchemeChoice from scheme-choice.vue. Listen with @scheme-change. No isCustomElement setting is needed.",
      code: `<script setup lang="ts">
import Scheme from '@/components/ui/vue/scheme.vue';
import SchemeChoice from '@/components/ui/vue/scheme-choice.vue';
</script>

<template>
  <Scheme remember />
  <SchemeChoice legend="Colour scheme" remember />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the button or the fieldset yourself and import scheme-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Host attributes: remember, storage-key, attribute, button-label (a template with {scheme} and {next}), auto-label, light-label and dark-label. Inside the button, data-artui-when=\"dark\" shows an element only while the scheme is dark. Event: artui-scheme-change on every host, detail { scheme }.",
      code: `<artui-scheme remember>
  <button type="button">
    <span class="artui-scheme-indicator" aria-hidden="true"></span>
    <span data-artui-when="auto">System</span>
    <span data-artui-when="light">Light</span>
    <span data-artui-when="dark">Dark</span>
  </button>
</artui-scheme>`,
    },
  ],
  related: ["Select"],
  donts: [
    {
      code: `<Scheme buttonLabel="Switch theme" />`,
      reason:
        "A name without {scheme} never says which scheme is on. A compile error in React and Vue; the element reports it in development.",
    },
    {
      code: `<artui-scheme>
  <button type="button">Theme</button>
</artui-scheme>`,
      reason:
        "The element names the button \"Colour scheme: System. Switch to Light.\", which does not contain the visible word \"Theme\", so speech users cannot say it. Show the scheme names with data-artui-when, or mark decorative text aria-hidden=\"true\".",
    },
    {
      code: `<artui-scheme>
  <fieldset>
    <label><input type="radio" name="scheme" value="light"> Light</label>
    <label><input type="radio" name="scheme" value="dark"> Dark</label>
  </fieldset>
</artui-scheme>`,
      reason:
        "No legend and no system option. Without a legend, screen readers announce \"Dark\" without saying what it is for; without auto, a visitor can never go back to following the system. The element reports both in development.",
    },
  ],
};
