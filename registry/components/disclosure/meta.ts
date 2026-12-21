import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Disclosure",
  description:
    "The <artui-disclosure> custom element wraps one native <details> that shows and hides a section: a \"Show more\", a filter panel, extra options in a form. The <details> opens and closes without script, finds closed text with find-in-page and is announced as expanded or collapsed. The element adds an open attribute and property on the host, kept in step both ways, an artui-open-change event, a CSS-only slide where the browser can animate to auto height, a drawn marker, wording that may change with the state, and printing of closed content. For a section with a real heading it takes a heading holding a --toggle button and the panel after it instead. In React and Vue a missing summary and a heading level outside 2 to 6 are compile errors; in development the element reports broken markup in every framework.",
  status: "beta",
  files: ["disclosure-element.ts", "disclosure.css"],
  frameworks: {
    react: { files: ["react/disclosure.tsx"], registryDependencies: ["lib/use-element-event.ts"] },
    vue: { files: ["vue/disclosure.vue"] },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom.ts", "lib/dom-types.ts", "lib/wcag.ts"],
  props: [
    {
      name: "summary",
      type: "AccessibleText | ReactElement",
      required: true,
      description: "What the toggle reads; say what it shows, such as \"Show filters\".",
      only: "react",
    },
    {
      name: "summary",
      type: "AccessibleText",
      required: false,
      oneOf: "summary",
      description: "What the toggle reads; say what it shows, such as \"Show filters\".",
      only: "vue",
    },
    {
      name: "summary slot",
      type: "slot",
      required: false,
      oneOf: "summary",
      description: "Markup for the toggle, such as a picture with a name.",
      only: "vue",
    },
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The content shown while open.",
    },
    {
      name: "openSummary",
      type: "AccessibleText | ReactElement",
      required: false,
      description: "Other words while open, such as \"Show less\".",
      vueType: "AccessibleText",
    },
    {
      name: "open-summary slot",
      type: "slot",
      required: false,
      description: "Markup for the toggle while open.",
      only: "vue",
    },
    {
      name: "open",
      type: "boolean",
      required: false,
      description: "Open state, controlled; update it in onOpenChange.",
      vue: "v-model:open",
    },
    {
      name: "defaultOpen",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Open at first render, also in the server HTML.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      required: false,
      description: "Runs when the user, find-in-page or a name group changes it.",
      vue: "@update:open",
    },
    {
      name: "headingLevel",
      type: "2 | 3 | 4 | 5 | 6",
      required: false,
      description: "Renders a real heading holding the toggle button.",
    },
    {
      name: "name",
      type: "string",
      required: false,
      when: "without headingLevel",
      description: "Native exclusive group: one open <details> per name.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on <artui-disclosure>.",
    },
  ],
  element: {
    tag: "artui-disclosure",
    attributes: [
      {
        name: "open",
        type: "boolean",
        required: false,
        description: "Open state, kept in step with the <details> or panel both ways.",
      },
    ],
    markup: [
      {
        element: "<details>",
        placement: "direct child",
        required: true,
        when: "details shape",
        description: "Opens and closes without script; name makes an exclusive group.",
      },
      {
        element: "<summary>",
        placement: "first in <details>",
        required: true,
        when: "details shape",
        needs: ["text"],
        description: "The toggle; no heading or control inside it.",
      },
      {
        element: "<h2> to <h6>",
        placement: "direct child",
        required: true,
        when: "heading shape",
        description: "Holds the toggle button.",
      },
      {
        element: "<button>",
        placement: "in the heading",
        required: true,
        when: "heading shape",
        needs: ["type=\"button\"", "commandfor", "command=\"--toggle\"", "aria-expanded", "text"],
        description: "The toggle; commandfor is the panel's id.",
      },
      {
        element: "panel",
        placement: "right after the heading",
        required: true,
        when: "heading shape",
        needs: ["id"],
        description: "The content; the element writes hidden=\"until-found\" while closed.",
      },
      {
        element: "[data-artui-when]",
        placement: "in the toggle",
        required: false,
        description: "\"open\" or \"closed\": words shown only in that state.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "A heading in <summary> is reported: JAWS and TalkBack drop it. headingLevel renders a real heading around the toggle button instead.",
    },
    {
      wcag: "1.3.2",
      description:
        "The content follows the toggle in the page, so after \"Show more\" the next thing read is what it revealed. Focus stays on the toggle.",
    },
    {
      wcag: "2.1.1",
      description: "The toggle is a native <summary> or <button>: Enter and Space open and close it, Tab moves on.",
    },
    {
      wcag: "2.4.6",
      description:
        "A toggle that reads only \"Open\" or \"Expand\", or the same words as the disclosure around it, is reported.",
    },
    {
      wcag: "2.4.7",
      description: "A focused toggle shows an outline, so it stays visible in forced colours.",
    },
    {
      wcag: "2.5.3",
      description:
        "Wording for one state is hidden with display: none, so the accessible name always matches the words on screen. An aria-label next to the text is reported.",
    },
    {
      wcag: "2.5.8",
      description: "The toggle is at least 44px tall.",
    },
    {
      wcag: "4.1.2",
      description:
        "The expanded state comes from <summary>, or aria-expanded on the heading's button. Links, buttons and fields inside the toggle, and a toggle without words, are reported.",
    },
  ],
  examples: [
    {
      name: "Show more",
      description: "The rest of a text, revealed in place after the toggle.",
      code: `<p>Our studio started in a garage in 2009.</p>
<Disclosure summary="Show more" openSummary="Show less">
  <p>Ten years later we moved into the old print works on the canal.</p>
</Disclosure>`,
    },
    {
      name: "Controlled",
      description: "Open state kept in the page's own state.",
      code: `const [open, setOpen] = useState(false);

<Disclosure summary="Show filters" open={open} onOpenChange={setOpen}>
  <FilterForm />
</Disclosure>`,
    },
    {
      name: "With a heading",
      description: "A section that belongs in the page outline: the toggle button sits inside a real heading.",
      code: `<Disclosure summary="Delivery options" headingLevel={2}>
  <p>Pick-up point, home delivery or locker.</p>
</Disclosure>`,
    },
    {
      name: "Vue",
      description:
        "Import disclosure.vue from the Vue layer files the CLI writes; it imports the element. Bind the state with v-model:open. Use the #summary slot for markup such as a picture with a name. vue-tsc rejects a heading-level outside 2 to 6 and a name with heading-level. No isCustomElement setting is needed.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Disclosure from '@/components/ui/vue/disclosure.vue';

const filtersOpen = ref(false);
</script>

<template>
  <Disclosure v-model:open="filtersOpen" summary="Show filters">
    <FilterForm />
  </Disclosure>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the <details> yourself and import disclosure-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Host attribute and property: open. Event: artui-open-change on the host, detail { open: boolean }, when the state changes other than through the host's open. Mark wording for one state with data-artui-when=\"open\" or \"closed\" inside the summary. For a section with a heading, write <h2><button type=\"button\" commandfor=\"panel-id\" command=\"--toggle\">…</button></h2> followed by <div id=\"panel-id\" hidden=\"until-found\"> inside <artui-disclosure> instead of the <details>; aria-expanded=\"true\" on the button opens it from the start.",
      code: `<artui-disclosure>
  <details>
    <summary>
      <span data-artui-when="closed">Show more</span>
      <span data-artui-when="open">Show less</span>
    </summary>
    <p>Ten years later we moved into the old print works on the canal.</p>
  </details>
</artui-disclosure>`,
    },
  ],
  related: ["Accordion", "Dialog"],
  donts: [
    {
      code: `<details>
  <summary><h3>Delivery options</h3></summary>
  …
</details>`,
      reason:
        "JAWS and TalkBack read a <summary> as a button and drop the heading inside it. Use headingLevel, or a heading holding a --toggle button. In development the element reports it.",
    },
    {
      code: `<summary>Filters <a href="/help">Help</a></summary>`,
      reason:
        "The summary is a button: a link inside it cannot be reached by keyboard or screen reader. Put the link next to the disclosure or in its content. In development the element reports it.",
    },
    {
      code: `<Disclosure summary="Expand">…</Disclosure>`,
      reason:
        "Screen readers already say expanded or collapsed. Say what it shows, such as \"Show filters\". In development the element reports it.",
    },
    {
      code: `<summary aria-label="Filters">Show more</summary>`,
      reason:
        "aria-label replaces the visible words, so voice control users cannot say what they see (WCAG 2.5.3). In development the element reports it.",
    },
    {
      code: `<p class="line-clamp-3">Long text…</p>
<button>Read more</button>`,
      reason:
        "Clamped text is half on screen but whole for screen readers, so the button does nothing for them. Show a complete first part, and put the rest in a Disclosure.",
    },
  ],
};
